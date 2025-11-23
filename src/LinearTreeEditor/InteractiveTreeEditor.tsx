import { useState, useCallback, useImperativeHandle, forwardRef, useMemo, useRef, useLayoutEffect } from 'react';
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

// Task 1.1: MenuCoordinatesインターフェースの定義
export interface MenuCoordinates {
  top: number;
  left: number;
  placement: 'below' | 'above';
}

// Task 1.2: ViewportInfoインターフェースの定義
export interface ViewportInfo {
  width: number;
  height: number;
  scrollX: number;
  scrollY: number;
}

interface MenuState {
  isOpen: boolean;
  position: TreePos | null;
  mode: MenuMode | null;
  coordinates: MenuCoordinates | null; // Task 1.1: coordinates フィールド追加
}

const initialMenuState: MenuState = {
  isOpen: false,
  position: null,
  mode: null,
  coordinates: null, // Task 1.1: 初期値設定
};

// Task 2.3: メニュー高さ推定関数
/**
 * メニューのモードと利用可能な仕様に基づいて、メニューの推定高さを計算
 * 
 * この関数は、EditMenuがマウントされる前に位置計算を行うための概算値を提供します。
 * 実際の高さはuseLayoutEffect内で測定され、必要に応じて位置が補正されます。
 * 
 * @param mode - メニューのモード（null=メインメニュー、'replace'/'insert'=サブメニュー）
 * @param specs - 利用可能な仕様の配列
 * @returns 推定されるメニューの高さ（ピクセル）
 */
export function estimateMenuHeight(
  mode: MenuMode | null,
  specs: TreeSpec[]
): number {
  // メインメニューの場合は固定値120px（3項目 × 40px想定）
  if (mode === null) {
    return 120;
  }
  
  // サブメニューの場合: 戻るボタン(40px) + 項目数 × 40px
  return 40 + specs.length * 40;
}

// Task 2.1: メニュー位置計算関数
/**
 * クリックされたカードの位置とビューポート情報に基づいてメニューの最適な座標を計算
 * 
 * Algorithm:
 * 1. レスポンシブ調整: ビューポート幅が768px未満の場合、メニュー幅を90%に制限
 * 2. cardElement.getBoundingClientRect()でカード位置取得
 * 3. デフォルト位置: カード下部、左端揃え
 * 4. 下端チェック: メニューがビューポート下端を超える場合は上部に表示
 * 5. 右端チェック: メニューがビューポート右端を超える場合は水平位置を調整
 * 
 * @param cardElement - クリックされたノードカードのDOM要素
 * @param menuDimensions - メニューの幅と高さ（0以下の場合はデフォルト値120を使用）
 * @param viewportInfo - ビューポートの幅、高さ、スクロール位置
 * @returns メニューの表示座標とplacement（'below' | 'above'）
 */
export function calculateMenuPosition(
  cardElement: HTMLElement,
  menuDimensions: { width: number; height: number },
  viewportInfo: ViewportInfo
): MenuCoordinates {
  // バリデーション: menuDimensionsが0または負の場合はデフォルト値を使用
  let menuWidth = menuDimensions.width > 0 ? menuDimensions.width : 120;
  let menuHeight = menuDimensions.height > 0 ? menuDimensions.height : 120;

  // Task 2.2: レスポンシブ対応 - ビューポート幅768px未満でメニュー幅を90%に制限
  if (viewportInfo.width < 768) {
    const maxResponsiveWidth = viewportInfo.width * 0.9;
    if (menuWidth > maxResponsiveWidth) {
      menuWidth = maxResponsiveWidth;
    }
  }

  // 1. カード位置を取得
  const cardRect = cardElement.getBoundingClientRect();

  // 2. デフォルト位置: カード下部、左端揃え
  let top = cardRect.bottom + viewportInfo.scrollY;
  let left = cardRect.left + viewportInfo.scrollX;
  let placement: 'below' | 'above' = 'below';

  // 3. 下端チェック: メニューがビューポート下端を超える場合は上部に表示
  if (top + menuHeight > viewportInfo.scrollY + viewportInfo.height) {
    top = cardRect.top + viewportInfo.scrollY - menuHeight;
    placement = 'above';
  }

  // 4. 右端チェック: メニューがビューポート右端を超える場合は水平位置を調整
  if (left + menuWidth > viewportInfo.scrollX + viewportInfo.width) {
    left = viewportInfo.scrollX + viewportInfo.width - menuWidth;
  }

  return {
    top,
    left,
    placement,
  };
}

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

    // Task 6.3: EditMenuへのrefを作成
    const menuRef = useRef<HTMLDivElement>(null);

    // Ref API の公開
    useImperativeHandle(ref, () => ({
      get: () => tree,
    }), [tree]);

    // Task 4.2: イベントハンドラの実装
    
    // ノードクリック時のハンドラ
    // Task 6.1: cardElement引数を追加し、位置計算を実行
    const handleNodeClick = useCallback((position: TreePos, cardElement: HTMLElement): void => {
      // cardElementの型チェックとnullチェック
      if (!cardElement || !(cardElement instanceof HTMLElement)) {
        console.warn('Invalid card element, using default position');
        setMenuState({
          isOpen: true,
          position,
          mode: null,
          coordinates: null,
        });
        return;
      }

      try {
        // 概算値によるメニュー高さ取得（メインメニューなのでmode: null）
        const estimatedHeight = estimateMenuHeight(null, specs);
        
        // ビューポート情報を取得
        const viewportInfo: ViewportInfo = {
          width: window.innerWidth,
          height: window.innerHeight,
          scrollX: window.scrollX,
          scrollY: window.scrollY,
        };

        // メニュー位置を計算
        const coordinates = calculateMenuPosition(
          cardElement,
          { width: 120, height: estimatedHeight },
          viewportInfo
        );

        // MenuStateを更新
        setMenuState({
          isOpen: true,
          position,
          mode: null,
          coordinates,
        });
      } catch (error) {
        console.error('Menu position calculation failed', error);
        // エラー時はデフォルト位置へフォールバック
        setMenuState({
          isOpen: true,
          position,
          mode: null,
          coordinates: null,
        });
      }
    }, [specs]);

    // メニューモード選択時のハンドラ
    const handleMenuModeSelect = useCallback((mode: MenuMode): void => {
      setMenuState(prev => ({
        ...prev,
        mode,
      }));
    }, []);

    // Task 6.2: メインメニューに戻るハンドラ
    const handleBackToMainMenu = useCallback((): void => {
      setMenuState(prev => ({
        ...prev,
        mode: null, // modeをnullにリセット
        // positionとcoordinatesは保持
      }));
    }, []);

    // Task 6.3: useLayoutEffectで実測値取得と位置補正
    useLayoutEffect(() => {
      // メニューが開いていて、menuRefが存在する場合のみ処理
      if (!menuState.isOpen || !menuRef.current) {
        return;
      }

      // 実測値を取得
      const actualHeight = menuRef.current.getBoundingClientRect().height;
      
      // 概算値を取得
      const estimatedHeight = estimateMenuHeight(menuState.mode, specs);
      
      // 差が10px以上の場合のみ再計算
      if (Math.abs(actualHeight - estimatedHeight) <= 10) {
        return;
      }

      // menuState.coordinatesが存在しない場合は再計算できない
      if (!menuState.coordinates) {
        return;
      }

      // cardElementを取得する必要があるが、ここでは保存されていない
      // そのため、positionから対応するNodeCardを探す
      const nodeCards = document.querySelectorAll('.node-card');
      let cardElement: HTMLElement | null = null;
      
      for (const card of Array.from(nodeCards)) {
        const cardPos = (card as HTMLElement).dataset.position;
        if (cardPos === JSON.stringify(menuState.position)) {
          cardElement = card as HTMLElement;
          break;
        }
      }

      if (!cardElement) {
        return;
      }

      try {
        // ビューポート情報を取得
        const viewportInfo: ViewportInfo = {
          width: window.innerWidth,
          height: window.innerHeight,
          scrollX: window.scrollX,
          scrollY: window.scrollY,
        };

        // 実測値を使って位置を再計算
        const newCoordinates = calculateMenuPosition(
          cardElement,
          { width: 120, height: actualHeight },
          viewportInfo
        );

        // 座標が変わった場合のみ更新
        if (
          newCoordinates.top !== menuState.coordinates.top ||
          newCoordinates.left !== menuState.coordinates.left ||
          newCoordinates.placement !== menuState.coordinates.placement
        ) {
          setMenuState(prev => ({
            ...prev,
            coordinates: newCoordinates,
          }));
        }
      } catch (error) {
        console.error('Menu position recalculation failed', error);
      }
    }, [menuState.isOpen, menuState.mode, menuState.position, menuState.coordinates, specs]);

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
          ref={menuRef}
          isOpen={menuState.isOpen}
          position={menuState.position}
          mode={menuState.mode}
          availableSpecs={availableSpecs}
          coordinates={menuState.coordinates}
          onModeSelect={handleMenuModeSelect}
          onSelect={handleMenuSpecSelect}
          onClose={handleMenuClose}
          onBackToMainMenu={handleBackToMainMenu}
        />
      </div>
    );
  }
);

InteractiveTreeEditor.displayName = 'InteractiveTreeEditor';
