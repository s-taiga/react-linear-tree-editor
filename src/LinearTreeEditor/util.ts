import * as z from "zod";

export type Tree = {
  type: string;
  name: string;
  children: Tree[];
  value: any;
};

/**
 * ノード仕様定義。type/name階層化と型制約情報を保持する。
 * 
 * 型制約フィールド（allowedChildTypes, allowedParentTypes）の仕様:
 * - Record<string, string[]>構造: キー = 許可するノードのtype名、値 = 許可するname配列
 * - ワイルドカード`"*"`のサポート:
 *   - typeレベル: キーが`"*"`の場合、すべてのtypeを許可
 *   - nameレベル: 値が`["*"]`の場合、そのtypeのすべてのnameを許可
 * - undefined時のデフォルト動作: すべてのtype/nameを許可（制約なし）
 * 
 * 例:
 * ```typescript
 * // conditional_operatorのandとorのみを子として許可
 * allowedChildTypes: { conditional_operator: ["and", "or"] }
 * 
 * // すべてのconditional_operatorを子として許可
 * allowedChildTypes: { conditional_operator: ["*"] }
 * 
 * // arithmetic_operatorとliteralのすべてを子として許可
 * allowedChildTypes: { 
 *   arithmetic_operator: ["*"], 
 *   literal: ["*"] 
 * }
 * 
 * // すべてのtype/nameを子として許可（明示的全許可）
 * allowedChildTypes: { "*": ["*"] }
 * 
 * // 未定義の場合、すべてのtype/nameを許可（デフォルト動作）
 * allowedChildTypes: undefined
 * ```
 */
export type TreeSpec = {
  type: string;
  name: string;
  children: number;
  value?: z.ZodLiteral | z.ZodString | z.ZodNumber;
  color?: [number, number, number];
  /**
   * 子ノードとして許可されるtype/nameのリスト。
   * - キー: 許可する子ノードのtype名、または "*"（すべてのtype）
   * - 値: 許可するname配列、または ["*"]（そのtypeのすべてのname）
   * - undefined: すべてのtype/nameを許可（デフォルト動作）
   */
  allowedChildTypes?: Record<string, string[]>;
  /**
   * 親ノードとして許可されるtype/nameのリスト。
   * - キー: 許可する親ノードのtype名、または "*"（すべてのtype）
   * - 値: 許可するname配列、または ["*"]（そのtypeのすべてのname）
   * - undefined: すべてのtype/nameを許可（デフォルト動作）
   */
  allowedParentTypes?: Record<string, string[]>;
};

export type DispNodes = {
  text: string;
  color: [number, number, number];
  pos: TreePos;
}[];

/**
 * Tree構造体中の特定のノードを指し示す位置情報
 */
export type TreePos = number[];

const placeholderSpec: TreeSpec = {
  type: "placeholder",
  name: "placeholder",
  children: 0,
  value: z.literal(null),
};

/**
 * TreeSpec配列からtype/nameでspecを検索するヘルパー関数
 * @param type - ノードのtype
 * @param name - ノードのname
 * @param specs - TreeSpec配列
 * @returns 見つかったTreeSpec、見つからない場合はundefined
 */
export function findSpec(
  type: string,
  name: string,
  specs: TreeSpec[]
): TreeSpec | undefined {
  return [...specs, placeholderSpec].find(
    (s) => s.type === type && s.name === name
  );
}

/**
 * 制約Record（allowedChildTypes/allowedParentTypes）をチェックするヘルパー関数
 * @param constraints - 制約Record（undefined可）
 * @param targetType - チェック対象のtype
 * @param targetName - チェック対象のname
 * @returns 制約を満たす場合true、満たさない場合false
 */
function checkConstraint(
  constraints: Record<string, string[]> | undefined,
  targetType: string,
  targetName: string
): boolean {
  if (constraints === undefined) {
    // 制約未定義の場合はすべて許可（デフォルト動作）
    return true;
  }

  // typeレベルのワイルドカードチェック
  const allowedNames = constraints[targetType] ?? constraints["*"];
  if (!allowedNames) {
    return false;
  }

  // nameレベルのワイルドカードチェック
  return allowedNames.includes("*") || allowedNames.includes(targetName);
}

/**
 * 親ノードと子ノードのtype/nameを受け取り、双方向制約チェックを実行
 * 
 * @param parentType - 親ノードのtype
 * @param parentName - 親ノードのname
 * @param childType - 子ノードのtype
 * @param childName - 子ノードのname
 * @param specs - TreeSpec配列
 * @returns 制約を満たす場合true、満たさない場合false
 */
export function isChildAllowed(
  parentType: string,
  parentName: string,
  childType: string,
  childName: string,
  specs: TreeSpec[]
): boolean {
  const parentSpec = findSpec(parentType, parentName, specs);
  const childSpec = findSpec(childType, childName, specs);

  if (!parentSpec || !childSpec) {
    return false;
  }

  // 親の制約チェック（親→子）
  const parentConstraintOk = checkConstraint(
    parentSpec.allowedChildTypes,
    childType,
    childName
  );
  if (!parentConstraintOk) {
    return false;
  }

  // 子の制約チェック（子→親）
  const childConstraintOk = checkConstraint(
    childSpec.allowedParentTypes,
    parentType,
    parentName
  );
  if (!childConstraintOk) {
    return false;
  }

  return true;
}

/**
 * 型制約違反のエラーメッセージを生成するヘルパー関数
 * @param message - 基本エラーメッセージ
 * @param spec - TreeSpec（制約情報を持つ）
 * @param constraintType - 'parent' or 'child'
 * @returns 詳細なエラーメッセージ
 */
function buildConstraintErrorMessage(
  message: string,
  spec: TreeSpec | undefined,
  constraintType: "parent" | "child"
): string {
  let errorMsg = `Type constraint violation: ${message}`;

  if (spec) {
    const constraints =
      constraintType === "parent"
        ? spec.allowedChildTypes
        : spec.allowedParentTypes;

    if (constraints) {
      const allowedTypes = Object.keys(constraints);
      const label =
        constraintType === "parent"
          ? "Parent allows child types"
          : "Child allows parent types";
      errorMsg += ` ${label}: [${allowedTypes.join(", ")}]`;
    }
  }

  return errorMsg;
}

/**
 * ノード挿入時の型制約を検証する内部関数
 * 
 * 検証内容:
 * 1. 挿入位置の親ノードが新規ノードを子として許可するか
 * 2. 新規ノードが挿入位置の親を親として許可するか
 * 3. 新規ノードが挿入位置の既存ノードを子として許可するか
 * 4. 挿入位置の既存ノードが新規ノードを親として許可するか
 * 
 * @param tree - 現在の木構造
 * @param pos - 挿入位置
 * @param newType - 挿入するノードのTreeSpec
 * @param specs - TreeSpec配列
 * @throws Error - 型制約違反時（詳細なエラーメッセージ含む）
 */
export function validateInsertConstraint(
  tree: Tree,
  pos: TreePos,
  newType: TreeSpec,
  specs: TreeSpec[]
): void {
  // foldTreeAtPosを使用して指定位置で検証を実行
  foldTreeAtPos<void, [TreeSpec, TreeSpec[]]>(
    tree,
    pos,
    (currentNode, parentNode, _pos, newType, specs) => {
      const newNodeType = newType.type;
      const newNodeName = newType.name;

      // 1. 親ノードが新規ノードを子として許可するかチェック
      if (parentNode !== null) {
        const parentType = parentNode.type;
        const parentName = parentNode.name;

        const allowedByParent = isChildAllowed(
          parentType,
          parentName,
          newNodeType,
          newNodeName,
          specs
        );

        if (!allowedByParent) {
          const parentSpec = findSpec(parentType, parentName, specs);
          const message = `Cannot insert child type '${newNodeType}' (name: '${newNodeName}') into parent type '${parentType}' (name: '${parentName}').`;
          throw new Error(
            buildConstraintErrorMessage(message, parentSpec, "parent")
          );
        }
      }

      // 2. 新規ノードが既存ノード（挿入位置のノード）を子として許可するかチェック
      const existingChildType = currentNode.type;
      const existingChildName = currentNode.name;

      const allowedAsChild = isChildAllowed(
        newNodeType,
        newNodeName,
        existingChildType,
        existingChildName,
        specs
      );

      if (!allowedAsChild) {
        const newSpec = findSpec(newNodeType, newNodeName, specs);
        const message = `New node type '${newNodeType}' (name: '${newNodeName}') cannot have existing node type '${existingChildType}' (name: '${existingChildName}') as child.`;
        throw new Error(
          buildConstraintErrorMessage(message, newSpec, "parent")
        );
      }

      // void型を返す（検証のみ実行）
      return undefined as void;
    },
    newType,
    specs
  );
}

/**
 * ノード置換時の型制約を検証する内部関数
 * 
 * 検証内容:
 * - 親ノードのallowedChildTypesに対して、置換後ノードのtype/nameが許可されているか
 * - 置換後ノードのallowedParentTypesに対して、親ノードのtype/nameが許可されているか
 * - Record構造によるtypeレベル・nameレベルの階層的チェック
 * 
 * @param tree - 現在の木構造
 * @param pos - 置換位置
 * @param newType - 置換後のノードのTreeSpec
 * @param specs - TreeSpec配列
 * @throws Error - 型制約違反時（詳細なエラーメッセージ含む）
 */
export function validateReplaceConstraint(
  tree: Tree,
  pos: TreePos,
  newType: TreeSpec,
  specs: TreeSpec[]
): void {
  // foldTreeAtPosを使用して指定位置で検証を実行
  foldTreeAtPos<void, [TreeSpec, TreeSpec[]]>(
    tree,
    pos,
    (_currentNode, parentNode, _pos, newType, specs) => {
      const newNodeType = newType.type;
      const newNodeName = newType.name;

      // 親ノードが置換後ノードを子として許可するかチェック
      if (parentNode !== null) {
        const parentType = parentNode.type;
        const parentName = parentNode.name;

        const allowedByParent = isChildAllowed(
          parentType,
          parentName,
          newNodeType,
          newNodeName,
          specs
        );

        if (!allowedByParent) {
          const parentSpec = findSpec(parentType, parentName, specs);
          const message = `Cannot replace with type '${newNodeType}' (name: '${newNodeName}') in parent type '${parentType}' (name: '${parentName}').`;
          throw new Error(
            buildConstraintErrorMessage(message, parentSpec, "parent")
          );
        }
      }

      // void型を返す（検証のみ実行）
      return undefined as void;
    },
    newType,
    specs
  );
}

/**
 * Tree構造体中の指定のノードを指定の種別のノードに置き換える
 * childrenの数異なる場合は子ノードをすべて削除する
 */
export function replaceNode(
  tree: Tree,
  pos: TreePos,
  newType: TreeSpec,
  specs: TreeSpec[]
): Tree {
  // Check spec existence first (before constraint validation)
  if (!specs.find((s) => s.type === newType.type && s.name === newType.name)) {
    throw new Error(`Spec not found for new type: ${newType.type}, name: ${newType.name}`);
  }
  
  // 型制約検証を実行（Fail Fast原則）
  validateReplaceConstraint(tree, pos, newType, specs);

  return transformTreeAtPos<[TreeSpec, TreeSpec[]]>(
    tree,
    pos,
    (tree, _parent, _pos, newType, specs) => {
      const currentNodeType = tree.type;
      const currentNodeName = tree.name;
      const spec = [...specs, placeholderSpec].find(
        (s) => s.type === currentNodeType && s.name === currentNodeName
      );
      if (!spec) {
        throw new Error(`Spec not found for type: ${currentNodeType}, name: ${currentNodeName}`);
      }
      if (
        spec.children !== newType.children ||
        !isDefEqual(spec.value, newType.value)
      ) {
        console.log("Replacing with new structure");
        const value =
          newType.value?.type === "literal"
            ? (newType.value as z.ZodLiteral<any>).value
            : null;
        return {
          type: newType.type,
          name: newType.name,
          value,
          children: replicatePlaceholder(newType.children),
        };
      } else {
        console.log("Replacing type only");
        return { 
          ...tree, 
          type: newType.type,
          name: newType.name,
        };
      }
    },
    newType,
    specs
  );
}

/**
 * 指定位置にノードを挿入する \
 * 挿入予定のノードの子要素数が0の場合はエラー \
 * 新しいノードの配下に現在あるノードを配置する
 * @param tree
 * @param pos
 * @param newType
 * @param specs
 */
export function insertNode(tree: Tree, pos: TreePos, newType: TreeSpec, specs: TreeSpec[]): Tree {
  // 型制約検証を実行（Fail Fast原則）
  validateInsertConstraint(tree, pos, newType, specs);

  return transformTreeAtPos<[TreeSpec, TreeSpec[]]>(
    tree,
    pos,
    (tree, _parent, _pos, newType: TreeSpec, _specs: TreeSpec[]) => {
      if (newType.children === 0) {
        throw new Error("Cannot insert a leaf node");
      }
      const value =
        newType.value?.type === "literal"
          ? (newType.value as z.ZodLiteral<any>).value
          : null;
      return {
        type: newType.type,
        name: newType.name,
        value,
        children: [tree, ...replicatePlaceholder(newType.children - 1)],
      };
    },
    newType,
    specs
  );
}

/**
 * 指定位置のノードをplaceholderノードに置き換える
 * @param tree
 * @param pos
 */
export function deleteNode(tree: Tree, pos: TreePos): Tree {
  return transformTreeAtPos<[]>(tree, pos, (_node, _parent, _pos) => {
    return {
      type: "placeholder",
      name: "placeholder",
      children: [],
      value: null,
    };
  });
}

/**
 * 指定位置のノードの値を更新する
 * @param tree
 * @param pos
 * @param newValue
 * @param specs
 * @returns
 */
export function updateNodeValue(
  tree: Tree,
  pos: TreePos,
  newValue: any,
  specs: TreeSpec[]
): Tree {
  return transformTreeAtPos<[any, TreeSpec[]]>(
    tree,
    pos,
    (tree, _parent, _pos, newValue, specs) => {
      const currentNodeType = tree.type;
      const currentNodeName = tree.name;
      const spec = [...specs, placeholderSpec].find(
        (s) => s.type === currentNodeType && s.name === currentNodeName
      );
      if (!spec) {
        throw new Error(`Spec not found for type: ${currentNodeType}, name: ${currentNodeName}`);
      }
      if (!spec.value) {
        throw new Error(
          `Type ${currentNodeType} does not support value update`
        );
      }
      const result = spec.value.safeParse(newValue);
      if (!result.success) {
        throw new Error(`Invalid value for type ${currentNodeType}`);
      }

      return {
        ...tree,
        value: newValue,
      };
    },
    newValue,
    specs
  );
}

/**
 * 木構造を配列構造に変換する
 * 二項演算子は無条件で中置演算子、それ以外の演算子は無条件で前置演算子として扱う
 * 演算子の優先順位は考慮しない
 * 子要素がさらに子要素を持つノードの場合は括弧で囲む
 * @param tree
 */
export function transformTreeToArray(
  tree: Tree,
  specs: TreeSpec[],
  thema: ColorTheme = "pastel"
): DispNodes {
  return _transformTreeToArray(tree, specs, thema)[0];
}

type ColorTheme = "normal" | "dark" | "pastel";

/**
 * RGB値の色を出力する
 * 下記の色のループ1週を1とした時に、引数の値 * sqrt(2) / 2 % 1の色
 * #ff0000 -> #ffff00 -> #00ff00 -> #00ffff -> #0000ff -> #ff00ff -> #ff0000
 * @param i
 */
function generateColor(
  i: number,
  thema: ColorTheme = "pastel"
): [number, number, number] {
  const t = (((i * Math.SQRT2) / 2) % 1) * 6;

  const [offset, max] = {
    normal: [0, 255],
    dark: [0, 235],
    pastel: [20, 255],
  }[thema];

  if (t < 1) {
    return [max, offset + Math.round((max - offset) * t), offset];
  } else if (t < 2) {
    return [offset + Math.round((max - offset) * (2 - t)), max, offset];
  } else if (t < 3) {
    return [offset, max, offset + Math.round((max - offset) * (t - 2))];
  } else if (t < 4) {
    return [offset, offset + Math.round((max - offset) * (4 - t)), max];
  } else if (t < 5) {
    return [offset + Math.round((max - offset) * (t - 4)), offset, max];
  } else {
    return [max, offset, offset + Math.round((max - offset) * (6 - t))];
  }
}

function _transformTreeToArray(
  tree: Tree,
  specs: TreeSpec[],
  thema: ColorTheme
): [DispNodes, boolean] {
  const childrenArrays = tree.children
    .map((child) => _transformTreeToArray(child, specs, thema))
    .map(([_nodes, depth], i) => {
      const nodes = _nodes.map((n) => ({ ...n, pos: [i, ...n.pos] }));
      return depth
        ? [
            { text: "(", color: nodes[0].color, pos: [i] },
            ...nodes,
            { text: ")", color: nodes[0].color, pos: [i] },
          ]
        : nodes;
    });
  const nodeArr = [tree.type === "placeholder" ? "_" : tree.name];
  const idx = specs.findIndex((s) => s.type === tree.type && s.name === tree.name);
  const specColor = specs[idx]?.color;
  const color =
    specColor ?? generateColor(idx === -1 ? specs.length : idx, thema);
  if (tree.value !== undefined && tree.value !== null) {
    nodeArr.push(`${tree.value}`);
  }
  const node: DispNodes = nodeArr.map((text) => ({ text, color, pos: [] }));

  if (childrenArrays.length === 0) {
    return [node, false];
  } else if (childrenArrays.length === 2) {
    const [left, right] = childrenArrays;

    // 二項演算子
    return [[...left, ...node, ...right], true];
  } else {
    // 前置演算子
    return [[...node, ...childrenArrays.flat()], true];
  }
}

/**
 * 木構造の指定位置まで再帰的にトラバースし、任意の型に集約する汎用関数
 * array.reduceのような動作をTreePosに対して行う
 * 
 * @template R - 戻り値の型（任意）
 * @template Args - 追加引数の型
 * @param tree - 現在の木構造
 * @param pos - 対象位置
 * @param fn - 対象位置で実行する関数（任意の型を返せる）
 * @param args - 関数に渡す追加引数
 * @returns 関数の戻り値（型R）
 */
function foldTreeAtPos<R, Args extends any[]>(
  tree: Tree,
  pos: TreePos,
  fn: (node: Tree, parent: Tree | null, pos: TreePos, ...args: Args) => R,
  ...args: Args
): R {
  const traverse = (
    currentNode: Tree,
    currentPos: TreePos,
    parentNode: Tree | null
  ): R => {
    if (currentPos.length === 0) {
      return fn(currentNode, parentNode, currentPos, ...args);
    } else {
      const [head, ...tail] = currentPos;
      if (head < 0 || head >= currentNode.children.length) {
        throw new Error(`Invalid position: ${head}`);
      }
      return traverse(currentNode.children[head], tail, currentNode);
    }
  };

  return traverse(tree, pos, null);
}

/**
 * 木構造の指定位置のノードを変換し、新しい木構造全体を返す
 * Tree型専用のfoldTreeAtPos。変換後の木構造全体を再構築する。
 * 
 * @template Args - 追加引数の型
 * @param tree - 現在の木構造
 * @param pos - 対象位置
 * @param fn - 対象位置で実行する関数（Tree型を返す）
 * @param args - 関数に渡す追加引数
 * @returns 変換後の木構造全体
 */
function transformTreeAtPos<Args extends any[]>(
  tree: Tree,
  pos: TreePos,
  fn: (node: Tree, parent: Tree | null, pos: TreePos, ...args: Args) => Tree,
  ...args: Args
): Tree {
  if (pos.length === 0) {
    return fn(tree, null, pos, ...args);
  } else {
    const [head, ...tail] = pos;
    if (head < 0 || head >= tree.children.length) {
      throw new Error(`Invalid position: ${head}`);
    }
    const newChildren = [...tree.children];
    newChildren[head] = transformTreeAtPos(
      tree.children[head],
      tail,
      fn,
      ...args
    );
    return { ...tree, children: newChildren };
  }
}

const isDefEqual = (zdef?: z.ZodTypeAny, ydef?: z.ZodTypeAny): boolean =>
  (zdef === null && ydef === null) || zdef?.type === ydef?.type;

const replicatePlaceholder = (num: number): Tree[] =>
  [...Array(num)].map(() => ({
    type: "placeholder",
    name: "placeholder",
    children: [],
    value: null,
  }));

/**
 * 指定位置で許可される子ノード型のリストを取得
 * 
 * 処理フロー:
 * 1. 親ノードのTreeSpecを取得
 * 2. 親のallowedChildTypesからキー（type）を抽出
 * 3. 各typeについて、specs配列に存在するname候補を取得
 * 4. 各候補のallowedParentTypesで親が許可されているか双方向チェック
 * 5. 許可されたtype値のユニークリストを返す
 * 
 * @param tree - 現在の木構造
 * @param pos - 親ノードの位置
 * @param specs - TreeSpec配列
 * @returns 許可される子ノードのtype値リスト（重複なし）
 */
export function getAllowedChildTypes(
  tree: Tree,
  pos: TreePos,
  specs: TreeSpec[]
): string[] {
  try {
    return foldTreeAtPos<string[], [TreeSpec[]]>(
      tree,
      pos,
      (parentNode, _grandParent, _pos, specs) => {
        const parentType = parentNode.type;
        const parentName = parentNode.name;
        const parentSpec = findSpec(parentType, parentName, specs);

        if (!parentSpec) {
          return [];
        }

        const allowedChildTypes = parentSpec.allowedChildTypes;
        const allowedTypes = new Set<string>();

        // specs配列からすべてのユニークなtypeを取得
        const allTypes = new Set(specs.map((s) => s.type));

        if (allowedChildTypes === undefined) {
          // 制約未定義の場合、すべての型を許可（デフォルト動作）
          allTypes.forEach((type) => {
            // 各typeについて、双方向チェックで許可される候補が1つでもあれば追加
            const hasAllowedName = specs
              .filter((s) => s.type === type)
              .some((childSpec) =>
                isChildAllowed(
                  parentType,
                  parentName,
                  childSpec.type,
                  childSpec.name,
                  specs
                )
              );
            if (hasAllowedName) {
              allowedTypes.add(type);
            }
          });
        } else {
          // 制約定義ありの場合、allowedChildTypesのキーから候補typeを抽出
          const candidateTypes = Object.keys(allowedChildTypes);

          candidateTypes.forEach((candidateType) => {
            if (candidateType === "*") {
              // ワイルドカード: すべてのtypeをチェック
              allTypes.forEach((type) => {
                const hasAllowedName = specs
                  .filter((s) => s.type === type)
                  .some((childSpec) =>
                    isChildAllowed(
                      parentType,
                      parentName,
                      childSpec.type,
                      childSpec.name,
                      specs
                    )
                  );
                if (hasAllowedName) {
                  allowedTypes.add(type);
                }
              });
            } else {
              // 特定のtype: specs配列に存在するか確認
              if (allTypes.has(candidateType)) {
                // 双方向チェックで許可される候補が1つでもあれば追加
                const hasAllowedName = specs
                  .filter((s) => s.type === candidateType)
                  .some((childSpec) =>
                    isChildAllowed(
                      parentType,
                      parentName,
                      childSpec.type,
                      childSpec.name,
                      specs
                    )
                  );
                if (hasAllowedName) {
                  allowedTypes.add(candidateType);
                }
              }
            }
          });
        }

        return Array.from(allowedTypes);
      },
      specs
    );
  } catch (error) {
    // 無効な位置の場合、空配列を返す
    return [];
  }
}

/**
 * 指定位置で置換可能なノード型のリストを取得
 * 
 * 処理フロー:
 * 1. 現在のノードと親ノードのTreeSpecを取得
 * 2. 全TreeSpecに対してフィルタリング:
 *    a. 親のallowedChildTypesで許可されているか（Record構造チェック）
 *    b. 候補のallowedParentTypesで親が許可されているか（Record構造チェック）
 *    c. 現在のノードと候補の子要素数が一致するか
 * 3. 条件を満たすTreeSpecのリストを返す
 * 
 * @param tree - 現在の木構造
 * @param pos - 置換対象ノードの位置
 * @param specs - TreeSpec配列
 * @returns 置換可能なTreeSpecのリスト（重複なし）
 */
export function getAllowedReplaceTypes(
  tree: Tree,
  pos: TreePos,
  specs: TreeSpec[]
): TreeSpec[] {
  try {
    return foldTreeAtPos<TreeSpec[], [TreeSpec[]]>(
      tree,
      pos,
      (currentNode, parentNode, _pos, specs) => {
        const currentChildrenCount = currentNode.children.length;

        // specs配列をフィルタリング
        return specs.filter((candidateSpec) => {
          // 1. 子要素数が一致するかチェック
          if (candidateSpec.children !== currentChildrenCount) {
            return false;
          }

          // 2. 親ノードが存在する場合、双方向制約チェック
          if (parentNode !== null) {
            const parentType = parentNode.type;
            const parentName = parentNode.name;
            const candidateType = candidateSpec.type;
            const candidateName = candidateSpec.name;

            const allowed = isChildAllowed(
              parentType,
              parentName,
              candidateType,
              candidateName,
              specs
            );

            if (!allowed) {
              return false;
            }
          }

          // 3. すべてのチェックをパス
          return true;
        });
      },
      specs
    );
  } catch (error) {
    // 無効な位置の場合、空配列を返す
    return [];
  }
}

/**
 * TreeSpec配列の型制約定義を検証
 * 
 * 検証項目:
 * 1. 循環参照検出: DFS + 訪問済みセット + 再帰スタック
 * 2. 制約矛盾検出: A→Bを許可、B→Aを禁止のような非対称性
 * 3. 存在しないtypeへの参照チェック
 * 
 * エラー情報の構造:
 * - type: 'circular_reference' | 'constraint_conflict' | 'invalid_reference'
 * - message: 人間可読なエラーメッセージ
 * - path: 循環参照の場合、type名の経路配列（例: ["conditional_operator", "literal", "conditional_operator"]）
 * - details: 矛盾の場合、関連するtype/name情報
 * 
 * @param specs - TreeSpec配列
 * @returns 検証結果（成功 or 詳細なエラー情報）
 */
export function validateSpecDefinitions(
  specs: TreeSpec[]
): 
  | { valid: true }
  | {
      valid: false;
      errors: Array<{
        type: "circular_reference" | "constraint_conflict" | "invalid_reference";
        message: string;
        path?: string[];
        details?: Record<string, any>;
      }>;
    } {
  const errors: Array<{
    type: "circular_reference" | "constraint_conflict" | "invalid_reference";
    message: string;
    path?: string[];
    details?: Record<string, any>;
  }> = [];

  // すべてのtype名を収集
  const allTypes = new Set(specs.map((s) => s.type));

  // 1. 存在しないtypeへの参照チェック
  for (const spec of specs) {
    if (spec.allowedChildTypes) {
      for (const childType of Object.keys(spec.allowedChildTypes)) {
        if (childType !== "*" && !allTypes.has(childType)) {
          errors.push({
            type: "invalid_reference",
            message: `Type '${spec.type}' (name: '${spec.name}') references non-existent child type '${childType}'`,
            details: {
              parentType: spec.type,
              parentName: spec.name,
              invalidChildType: childType,
            },
          });
        }
      }
    }

    if (spec.allowedParentTypes) {
      for (const parentType of Object.keys(spec.allowedParentTypes)) {
        if (parentType !== "*" && !allTypes.has(parentType)) {
          errors.push({
            type: "invalid_reference",
            message: `Type '${spec.type}' (name: '${spec.name}') references non-existent parent type '${parentType}'`,
            details: {
              childType: spec.type,
              childName: spec.name,
              invalidParentType: parentType,
            },
          });
        }
      }
    }
  }

  // 2. 循環参照検出（DFS + 再帰スタック）
  const visited = new Set<string>();
  const recStack = new Set<string>();

  function detectCycle(
    currentType: string,
    path: string[]
  ): string[] | null {
    if (recStack.has(currentType)) {
      // 循環を検出
      const cycleStart = path.indexOf(currentType);
      return path.slice(cycleStart).concat(currentType);
    }

    if (visited.has(currentType)) {
      return null;
    }

    visited.add(currentType);
    recStack.add(currentType);

    // 現在のtypeのspecsを取得
    const currentSpecs = specs.filter((s) => s.type === currentType);

    for (const spec of currentSpecs) {
      if (spec.allowedChildTypes) {
        for (const childType of Object.keys(spec.allowedChildTypes)) {
          if (childType !== "*" && allTypes.has(childType)) {
            // 自己参照は循環参照ではない（ツリー構造として有効）
            if (childType === currentType) {
              continue;
            }

            const cyclePath = detectCycle(childType, [...path, currentType]);
            if (cyclePath) {
              return cyclePath;
            }
          }
        }
      }
    }

    recStack.delete(currentType);
    return null;
  }

  for (const type of allTypes) {
    const cyclePath = detectCycle(type, []);
    if (cyclePath) {
      errors.push({
        type: "circular_reference",
        message: `Circular reference detected in type constraints: ${cyclePath.join(" -> ")}`,
        path: cyclePath,
        details: {
          cycle: cyclePath,
        },
      });
      break; // 最初の循環参照のみ報告
    }
  }

  // 3. 制約矛盾検出（A→Bを許可、B→Aを禁止）
  for (const parentSpec of specs) {
    if (parentSpec.allowedChildTypes) {
      for (const [childType, childNames] of Object.entries(
        parentSpec.allowedChildTypes
      )) {
        if (childType === "*") continue;

        // childType のspecsを取得
        const childSpecs = specs.filter((s) => s.type === childType);

        for (const childSpec of childSpecs) {
          // childNames配列に含まれるか、または["*"]の場合
          const isChildNameAllowed =
            childNames.includes("*") || childNames.includes(childSpec.name);

          if (!isChildNameAllowed) {
            continue;
          }

          // 親→子は許可されている
          // 子→親が禁止されているかチェック
          if (childSpec.allowedParentTypes) {
            const parentType = parentSpec.type;
            const parentName = parentSpec.name;

            const parentNamesAllowed =
              childSpec.allowedParentTypes[parentType] ||
              childSpec.allowedParentTypes["*"];

            if (!parentNamesAllowed) {
              // 親のtypeが子の許可リストにない
              errors.push({
                type: "constraint_conflict",
                message: `Constraint conflict: Parent type '${parentType}' (name: '${parentName}') allows child type '${childType}' (name: '${childSpec.name}'), but child does not allow this parent`,
                details: {
                  parentType,
                  parentName,
                  childType,
                  childName: childSpec.name,
                },
              });
            } else if (
              !parentNamesAllowed.includes("*") &&
              !parentNamesAllowed.includes(parentName)
            ) {
              // 親のnameが子の許可リストにない
              errors.push({
                type: "constraint_conflict",
                message: `Constraint conflict: Parent type '${parentType}' (name: '${parentName}') allows child type '${childType}' (name: '${childSpec.name}'), but child does not allow parent name '${parentName}'`,
                details: {
                  parentType,
                  parentName,
                  childType,
                  childName: childSpec.name,
                  allowedParentNames: parentNamesAllowed,
                },
              });
            }
          }
        }
      }
    }
  }

  if (errors.length > 0) {
    return { valid: false, errors };
  }

  return { valid: true };
}

