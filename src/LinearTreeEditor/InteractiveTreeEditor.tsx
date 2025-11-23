import { useState, useCallback, useImperativeHandle, forwardRef, useMemo } from 'react';
import { NodeCard } from './NodeCard';
import { EditMenu } from './EditMenu';
import type { MenuMode } from './EditMenu';
import type { Tree, TreeSpec, TreePos } from './util';
import {
  transformTreeToArray,
  replaceNode,
  insertNode,
  deleteNode,
  updateNodeValue,
  getAllowedReplaceTypes,
  isChildAllowed,
} from './util';
import './InteractiveTreeEditor.css';

export type ColorTheme = 'normal' | 'dark' | 'pastel';

export interface InteractiveTreeEditorProps {
  specs: TreeSpec[];
  initial?: Tree;
  theme?: ColorTheme;
  onTreeChange?: (tree: Tree) => void;
}

export interface TreeEditorHandle {
  get: () => Tree | undefined;
}

interface MenuState {
  isOpen: boolean;
  position: TreePos | null;
  mode: MenuMode | null;
}

const initialMenuState: MenuState = {
  isOpen: false,
  position: null,
  mode: null,
};

export const InteractiveTreeEditor = forwardRef<TreeEditorHandle, InteractiveTreeEditorProps>(
  ({ specs, initial, theme = 'normal', onTreeChange }, ref) => {
    // Task 4.1: ツリー状態とメニュー状態の初期化
    const [tree, setTree] = useState<Tree | undefined>(initial ?? {
        name: "placeholder",
        type: "placeholder",
        children: [],
        value: null,
    });
    const [menuState, setMenuState] = useState<MenuState>(initialMenuState);

    // Ref API の公開
    useImperativeHandle(ref, () => ({
      get: () => tree,
    }), [tree]);

    // Task 4.2: イベントハンドラの実装
    
    // ノードクリック時のハンドラ
    const handleNodeClick = useCallback((position: TreePos): void => {
      setMenuState({
        isOpen: true,
        position,
        mode: null,
      });
    }, []);

    // メニューモード選択時のハンドラ
    const handleMenuModeSelect = useCallback((mode: MenuMode): void => {
      setMenuState(prev => ({
        ...prev,
        mode,
      }));
    }, []);

    // メニュー閉じるハンドラ
    const handleMenuClose = useCallback((): void => {
      setMenuState(initialMenuState);
    }, []);

    // Task 4.3: ノード操作ロジックの統合
    
    // ノード選択時のハンドラ（置換/挿入/削除）
    const handleMenuSpecSelect = useCallback((spec: TreeSpec | null): void => {
      if (!tree || !menuState.position) return;

      try {
        let newTree: Tree;

        if (spec === null) {
          // 削除（プレースホルダーに置換）
          newTree = deleteNode(tree, menuState.position);
        } else if (menuState.mode === 'replace') {
          // 置換
          newTree = replaceNode(tree, menuState.position, spec, specs);
        } else if (menuState.mode === 'insert') {
          // 挿入
          newTree = insertNode(tree, menuState.position, spec, specs);
        } else {
          return;
        }

        setTree(newTree);
        onTreeChange?.(newTree);
        setMenuState(initialMenuState);
      } catch (error) {
        console.error('Node operation failed:', error);
        setMenuState(initialMenuState);
      }
    }, [tree, menuState.position, menuState.mode, specs, onTreeChange]);

    // 値変更時のハンドラ
    const handleValueChange = useCallback((position: TreePos, value: unknown): void => {
      if (!tree) return;

      try {
        const newTree = updateNodeValue(tree, position, value, specs);
        setTree(newTree);
        onTreeChange?.(newTree);
      } catch (error) {
        console.error('Value update failed:', error);
      }
    }, [tree, specs, onTreeChange]);

    // レンダリング：treeがundefinedの場合は何も表示しない
    if (!tree) {
      return null;
    }

    // Helper function to get node from tree at position
    const getNodeAtPos = (tree: Tree, pos: TreePos): Tree | null => {
      let current = tree;
      for (const index of pos) {
        if (index >= current.children.length) return null;
        current = current.children[index];
      }
      return current;
    };

    // ノード配列の生成とTree情報の紐付け（メモ化）
    const enrichedNodeArray = useMemo(() => {
      // TODO: DispNodesにTree情報を紐付け、getNodeAtPosを使わないようにする
      const nodeArray = transformTreeToArray(tree, specs, theme);
      return nodeArray.map(node => {
        const treeNode = getNodeAtPos(tree, node.pos);
        const spec = treeNode ? specs.find(s => s.type === treeNode.type && s.name === treeNode.name) : undefined;
        return {
          ...node,
          treeNode,
          spec,
        };
      });
    }, [tree, specs, theme]);

    // availableSpecsの計算
    let availableSpecs: TreeSpec[] = [];
    if (menuState.isOpen && menuState.position && menuState.mode) {
      if (menuState.mode === 'replace') {
        availableSpecs = getAllowedReplaceTypes(tree, menuState.position, specs);
      } else if (menuState.mode === 'insert') {
        const currentPosition = menuState.position;
        const targetNode = getNodeAtPos(tree, currentPosition);
        
        // ターゲットノードの親を取得
        const parentPos = currentPosition.slice(0, -1);
        const parentNode = parentPos.length === 0 ? tree : getNodeAtPos(tree, parentPos);
        
        if (targetNode) {
          // 挿入可能なノードをフィルタリング
          availableSpecs = specs.filter(candidateSpec => {
            // 1. 子要素数が1以上でなければならない
            if (candidateSpec.children === 0) {
              return false;
            }

            // 2. 新規ノードが既存のターゲットノードを子として受け入れる必要がある
            const canAcceptTargetAsChild = isChildAllowed(
              candidateSpec.type,
              candidateSpec.name,
              targetNode.type,
              targetNode.name,
              specs
            );

            if (!canAcceptTargetAsChild) {
              return false;
            }

            // 3. 親ノードが存在する場合、親が新規ノードを子として受け入れる必要がある
            if (parentNode) {
              const parentAcceptsCandidate = isChildAllowed(
                parentNode.type,
                parentNode.name,
                candidateSpec.type,
                candidateSpec.name,
                specs
              );
              
              if (!parentAcceptsCandidate) {
                return false;
              }
            }

            return true;
          });
        }
      }
    }

    return (
      <div className="interactive-tree-editor">
        {enrichedNodeArray.map((node, index) => (
            <NodeCard
              key={`${node.pos.join('-')}-${index}`}
              text={node.text}
              color={node.color}
              position={node.pos}
              isSelected={
                menuState.isOpen &&
                menuState.position !== null &&
                JSON.stringify(node.pos) === JSON.stringify(menuState.position)
              }
              hasValue={node.spec?.value !== undefined}
              value={node.treeNode?.value}
              valueSchema={node.spec?.value}
              onClick={handleNodeClick}
              onValueChange={handleValueChange}
            />
          ))}
        <EditMenu
          isOpen={menuState.isOpen}
          position={menuState.position}
          mode={menuState.mode}
          availableSpecs={availableSpecs}
          onModeSelect={handleMenuModeSelect}
          onSelect={handleMenuSpecSelect}
          onClose={handleMenuClose}
        />
      </div>
    );
  }
);

InteractiveTreeEditor.displayName = 'InteractiveTreeEditor';
