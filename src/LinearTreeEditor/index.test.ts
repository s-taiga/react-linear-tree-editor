import {
  replaceNode,
  insertNode,
  deleteNode,
  updateNodeValue,
  transformTreeToArray,
  type Tree,
  type TreeSpec,
} from "./util";
import { expect, describe, it } from "vitest";
import * as z from "zod";

import {} from "./index"

const specs: TreeSpec[] = [
  { type: "nodeA", children: 2 },
  { type: "nodeB", children: 1, value: z.string() },
  { type: "nodeC", children: 1, value: z.string() },
  { type: "nodeD", children: 1, value: z.literal("fixed") },
  { type: "leaf", children: 0, value: z.number() },
];
const sampleTree: Tree = {
  type: "nodeA",
  children: [
    {
      type: "nodeB",
      children: [
        {
          type: "leaf",
          children: [],
          value: 10,
        },
      ],
      value: "Node B Value",
    },
    {
      type: "nodeB",
      children: [
        {
          type: "placeholder",
          children: [],
          value: null,
        },
      ],
      value: "Node B Value",
    },
  ],
  value: null,
};

describe("replaceNode", () => {
  it("could replace root node", () => {
    const newType: TreeSpec = { type: "nodeB", children: 1, value: z.string() };
    const newTree = replaceNode(
      JSON.parse(JSON.stringify(sampleTree)),
      [],
      newType,
      specs
    );
    expect(newTree.type).toBe("nodeB");
    expect(newTree.children.length).toBe(1);
    expect(newTree.children[0].type).toBe("placeholder");
  });

  it("should replace a node with the same number and same type of children", () => {
    const newType: TreeSpec = { type: "nodeC", children: 1, value: z.string() };
    const newTree = replaceNode(
      JSON.parse(JSON.stringify(sampleTree)),
      [0],
      newType,
      specs
    );
    expect(newTree.type).toBe("nodeA");
    expect(newTree.children[0].type).toBe("nodeC");
    expect(newTree.children[0].value).toBe("Node B Value");
    expect(newTree.children[0].children.length).toBe(1);
    expect(newTree.children[0].children[0].type).toBe("leaf");
    expect(newTree.children[0].children[0].value).toBe(10);
  });
  it("should replace a node with same number but different type of children", () => {
    const newType: TreeSpec = {
      type: "nodeD",
      children: 1,
      value: z.literal("fixed"),
    };
    const newTree = replaceNode(
      JSON.parse(JSON.stringify(sampleTree)),
      [0],
      newType,
      specs
    );
    expect(newTree.type).toBe("nodeA");
    expect(newTree.children[0].type).toBe("nodeD");
    expect(newTree.children[0].value).toBe("fixed");
    expect(newTree.children[0].children.length).toBe(1);
    expect(newTree.children[0].children[0].type).toBe("placeholder");
  });
  it("should replace a node with different number of children", () => {
    const newType: TreeSpec = { type: "nodeA", children: 2 };
    const newTree = replaceNode(
      JSON.parse(JSON.stringify(sampleTree)),
      [0],
      newType,
      specs
    );
    expect(newTree.type).toBe("nodeA");
    expect(newTree.children[0].type).toBe("nodeA");
    expect(newTree.children[0].children.length).toBe(2);
    expect(newTree.children[0].children[0].type).toBe("placeholder");
    expect(newTree.children[0].children[1].type).toBe("placeholder");
  });
  it("should replace a leaf node", () => {
    const newType: TreeSpec = { type: "leaf", children: 0, value: z.number() };
    const newTree = replaceNode(
      JSON.parse(JSON.stringify(sampleTree)),
      [1],
      newType,
      specs
    );
    expect(newTree.type).toBe("nodeA");
    expect(newTree.children[1].type).toBe("leaf");
    expect(newTree.children[1].children.length).toBe(0);
    expect(newTree.children[1].value).toBe(null);
  });
  it("should relace placeholder node", () => {
    const newType: TreeSpec = { type: "leaf", children: 0, value: z.number() };
    const newTree = replaceNode(
      JSON.parse(JSON.stringify(sampleTree)),
      [1, 0],
      newType,
      specs
    );
    expect(newTree.type).toBe("nodeA");
    expect(newTree.children[1].type).toBe("nodeB");
    expect(newTree.children[1].children.length).toBe(1);
    expect(newTree.children[1].children[0].type).toBe("leaf");
    expect(newTree.children[1].children[0].children.length).toBe(0);
    expect(newTree.children[1].children[0].value).toBe(null);
  });
  it("should throw error when spec not found", () => {
    const newType: TreeSpec = { type: "unknownNode", children: 0 };
    expect(() =>
      replaceNode(JSON.parse(JSON.stringify(sampleTree)), [0], newType, specs)
    ).toThrowError("Spec not found for new type: unknownNode");
  });
  it("should throw error when position info is invalid", () => {
    const newType: TreeSpec = { type: "leaf", children: 0, value: z.number() };
    expect(() =>
      replaceNode(
        JSON.parse(JSON.stringify(sampleTree)),
        [2, 0],
        newType,
        specs
      )
    ).toThrowError("Invalid position: 2");
  });
});

describe("insertNode", () => {
  it("should insert a node at root", () => {
    const newType: TreeSpec = { type: "nodeA", children: 2 };
    const newTree = insertNode(
      JSON.parse(JSON.stringify(sampleTree)),
      [],
      newType
    );
    expect(newTree.type).toBe("nodeA");
    expect(newTree.children.length).toBe(2);
    expect(newTree.value).toBe(null);
    expect(newTree.children[0].type).toBe("nodeA");
    expect(newTree.children[1].type).toBe("placeholder");
  });
  it("should insert a node at specified position", () => {
    const newType: TreeSpec = { type: "nodeC", children: 1, value: z.string() };
    const newTree = insertNode(
      JSON.parse(JSON.stringify(sampleTree)),
      [0],
      newType
    );
    expect(newTree.type).toBe("nodeA");
    expect(newTree.children[0].type).toBe("nodeC");
    expect(newTree.children[0].children.length).toBe(1);
    expect(newTree.children[0].value).toBe(null);
    expect(newTree.children[0].children[0].type).toBe("nodeB");
    expect(newTree.children[0].children[0].value).toBe("Node B Value");
    expect(newTree.children[0].children[0].children.length).toBe(1);
    expect(newTree.children[0].children[0].children[0].type).toBe("leaf");
    expect(newTree.children[0].children[0].children[0].value).toBe(10);
  });
  it("should insert a relatively deep position", () => {
    const newType: TreeSpec = {
      type: "nodeD",
      children: 1,
      value: z.literal("fixed"),
    };
    const newTree = insertNode(
      JSON.parse(JSON.stringify(sampleTree)),
      [1, 0],
      newType
    );
    expect(newTree.type).toBe("nodeA");
    expect(newTree.children[1].type).toBe("nodeB");
    expect(newTree.children[1].children.length).toBe(1);
    expect(newTree.children[1].children[0].type).toBe("nodeD");
    expect(newTree.children[1].children[0].value).toBe("fixed");
    expect(newTree.children[1].children[0].children.length).toBe(1);
    expect(newTree.children[1].children[0].children[0].type).toBe(
      "placeholder"
    );
  });
  it("should throw error when inserting a leaf node", () => {
    const newType: TreeSpec = { type: "leaf", children: 0, value: z.number() };
    expect(() =>
      insertNode(JSON.parse(JSON.stringify(sampleTree)), [], newType)
    ).toThrowError("Cannot insert a leaf node");
  });
});

describe("deleteNode", () => {
  it("should delete root node", () => {
    const newTree = deleteNode(JSON.parse(JSON.stringify(sampleTree)), []);
    expect(newTree.type).toBe("placeholder");
    expect(newTree.children.length).toBe(0);
    expect(newTree.value).toBe(null);
  });
  it("should delete a node at specified position", () => {
    const newTree = deleteNode(JSON.parse(JSON.stringify(sampleTree)), [1]);
    expect(newTree.type).toBe("nodeA");
    expect(newTree.children[0].type).toBe("nodeB");
    expect(newTree.children[0].value).toBe("Node B Value");
    expect(newTree.children[0].children.length).toBe(1);
    expect(newTree.children[1].type).toBe("placeholder");
    expect(newTree.children[1].children.length).toBe(0);
    expect(newTree.children[1].value).toBe(null);
  });
  it("should delete a relatively deep node", () => {
    const newTree = deleteNode(JSON.parse(JSON.stringify(sampleTree)), [0, 0]);
    expect(newTree.type).toBe("nodeA");
    expect(newTree.children[0].type).toBe("nodeB");
    expect(newTree.children[0].children.length).toBe(1);
    expect(newTree.children[0].children[0].type).toBe("placeholder");
    expect(newTree.children[0].children[0].children.length).toBe(0);
    expect(newTree.children[0].children[0].value).toBe(null);
  });
  it("should not change placeholder node", () => {
    const newTree = deleteNode(JSON.parse(JSON.stringify(sampleTree)), [1, 0]);
    expect(JSON.stringify(newTree)).toBe(JSON.stringify(sampleTree));
  });
});

describe("updateNodeValue", () => {
  it("should update value of string value", () => {
    const newTree = updateNodeValue(
      JSON.parse(JSON.stringify(sampleTree)),
      [0],
      "Updated Value",
      specs
    );
    expect(newTree.type).toBe("nodeA");
    expect(newTree.children[0].type).toBe("nodeB");
    expect(newTree.children[0].value).toBe("Updated Value");
    expect(newTree.children[0].children.length).toBe(1);
    expect(newTree.children[0].children[0].type).toBe("leaf");
    expect(newTree.children[0].children[0].value).toBe(10);
  });

  it("should update value of number value", () => {
    const newTree = updateNodeValue(
      JSON.parse(JSON.stringify(sampleTree)),
      [0, 0],
      42,
      specs
    );
    expect(newTree.type).toBe("nodeA");
    expect(newTree.children[0].type).toBe("nodeB");
    expect(newTree.children[0].value).toBe("Node B Value");
    expect(newTree.children[0].children.length).toBe(1);
    expect(newTree.children[0].children[0].type).toBe("leaf");
    expect(newTree.children[0].children[0].value).toBe(42);
  });
  it("should throw error when updating value with invalid type", () => {
    expect(() =>
      updateNodeValue(
        JSON.parse(JSON.stringify(sampleTree)),
        [0],
        100, // invalid type, should be string
        specs
      )
    ).toThrowError("Invalid value for type nodeB");
  });
  it("should throw error when updating placeholder node", () => {
    expect(() =>
      updateNodeValue(
        JSON.parse(JSON.stringify(sampleTree)),
        [1, 0],
        "Some Value",
        specs
      )
    ).toThrowError("Invalid value for type placeholder");
  });
  it("should throw error when spec not found", () => {
    expect(() =>
      updateNodeValue(
        JSON.parse(JSON.stringify(sampleTree)),
        [0],
        "Value",
        [] // empty specs
      )
    ).toThrowError("Spec not found for type: nodeB");
  });
  it("should throw error when node does not support value update", () => {
    expect(() =>
      updateNodeValue(
        JSON.parse(JSON.stringify(sampleTree)),
        [],
        "Value",
        specs
      )
    ).toThrowError("Type nodeA does not support value update");
  });
});

describe("transformTreeToArray", () => {
  it("should transform tree to string array", () => {
    const result = transformTreeToArray(sampleTree, specs);
    expect(result).toEqual([
      { color: expect.any(Array), pos: [0], text: "(" },
      { color: expect.any(Array), pos: [0], text: "nodeB" },
      { color: expect.any(Array), pos: [0], text: "Node B Value" },
      { color: expect.any(Array), pos: [0, 0], text: "leaf" },
      { color: expect.any(Array), pos: [0, 0], text: "10" },
      { color: expect.any(Array), pos: [0], text: ")" },
      { color: expect.any(Array), pos: [], text: "nodeA" },
      { color: expect.any(Array), pos: [1], text: "(" },
      { color: expect.any(Array), pos: [1], text: "nodeB" },
      { color: expect.any(Array), pos: [1], text: "Node B Value" },
      { color: expect.any(Array), pos: [1, 0], text: "_" },
      { color: expect.any(Array), pos: [1], text: ")" },
    ]);
  });
});
