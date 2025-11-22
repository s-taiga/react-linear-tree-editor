import * as z from "zod";

export type Tree = {
  type: string;
  children: Tree[];
  value: any;
};

export type TreeSpec = {
  type: string;
  children: number;
  value?: z.ZodLiteral | z.ZodString | z.ZodNumber;
  color?: [number, number, number];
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
  children: 0,
  value: z.literal(null),
};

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
  return recursiveOnTreePos(
    tree,
    pos,
    (tree, _, newType, specs) => {
      if (!specs.find((s) => s.type === newType.type)) {
        throw new Error(`Spec not found for new type: ${newType.type}`);
      }
      const currentNodeType = tree.type;
      const spec = [...specs, placeholderSpec].find(
        (s) => s.type === currentNodeType
      );
      if (!spec) {
        throw new Error(`Spec not found for type: ${currentNodeType}`);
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
          value,
          children: replicatePlaceholder(newType.children),
        };
      } else {
        console.log("Replacing type only");
        tree.type = newType.type;
        return { ...tree };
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
 */
export function insertNode(tree: Tree, pos: TreePos, newType: TreeSpec): Tree {
  return recursiveOnTreePos(
    tree,
    pos,
    (tree, _, newType: TreeSpec) => {
      if (newType.children === 0) {
        throw new Error("Cannot insert a leaf node");
      }
      const value =
        newType.value?.type === "literal"
          ? (newType.value as z.ZodLiteral<any>).value
          : null;
      return {
        type: newType.type,
        value,
        children: [tree, ...replicatePlaceholder(newType.children - 1)],
      };
    },
    newType
  );
}

/**
 * 指定位置のノードをplaceholderノードに置き換える
 * @param tree
 * @param pos
 */
export function deleteNode(tree: Tree, pos: TreePos): Tree {
  return recursiveOnTreePos(tree, pos, (_, __) => {
    return {
      type: "placeholder",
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
  return recursiveOnTreePos(
    tree,
    pos,
    (tree, _, newValue, specs) => {
      const currentNodeType = tree.type;
      const spec = [...specs, placeholderSpec].find(
        (s) => s.type === currentNodeType
      );
      if (!spec) {
        throw new Error(`Spec not found for type: ${currentNodeType}`);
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
  const nodeArr = [tree.type === "placeholder" ? "_" : tree.type];
  const idx = specs.findIndex((s) => s.type === tree.type);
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

function recursiveOnTreePos<Args extends any[]>(
  tree: Tree,
  pos: TreePos,
  fn: (node: Tree, pos: TreePos, ...args: Args) => Tree,
  ...args: Args
): Tree {
  if (pos.length === 0) {
    return fn(tree, pos, ...args);
  } else {
    const [head, ...tail] = pos;
    if (head < 0 || head >= tree.children.length) {
      throw new Error(`Invalid position: ${head}`);
    }
    tree.children[head] = recursiveOnTreePos(
      tree.children[head],
      tail,
      fn,
      ...args
    );
    return { ...tree };
  }
}

const isDefEqual = (zdef?: z.ZodTypeAny, ydef?: z.ZodTypeAny): boolean =>
  (zdef === null && ydef === null) || zdef?.type === ydef?.type;

const replicatePlaceholder = (num: number): Tree[] =>
  [...Array(num)].map(() => ({
    type: "placeholder",
    children: [],
    value: null,
  }));
