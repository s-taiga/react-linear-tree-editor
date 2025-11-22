import {
  replaceNode,
  insertNode,
  deleteNode,
  updateNodeValue,
  transformTreeToArray,
  type Tree,
  type TreeSpec,
  // @ts-ignore - internal function for testing
  findSpec,
  // @ts-ignore - internal function for testing
  isChildAllowed,
  // @ts-ignore - internal function for testing
  validateInsertConstraint,
  // @ts-ignore - internal function for testing
  validateReplaceConstraint,
  // @ts-ignore - internal function for testing
  getAllowedChildTypes,
  // @ts-ignore - internal function for testing
  getAllowedReplaceTypes,
  // @ts-ignore - internal function for testing
  validateSpecDefinitions,
} from "./util";
import { expect, describe, it } from "vitest";
import * as z from "zod";

import {} from "./index"

const specs: TreeSpec[] = [
  { type: "operator", name: "nodeA", children: 2 },
  { type: "operator", name: "nodeB", children: 1, value: z.string() },
  { type: "operator", name: "nodeC", children: 1, value: z.string() },
  { type: "operator", name: "nodeD", children: 1, value: z.literal("fixed") },
  { type: "literal", name: "leaf", children: 0, value: z.number() },
];
const sampleTree: Tree = {
  type: "operator",
  name: "nodeA",
  children: [
    {
      type: "operator",
      name: "nodeB",
      children: [
        {
          type: "literal",
          name: "leaf",
          children: [],
          value: 10,
        },
      ],
      value: "Node B Value",
    },
    {
      type: "operator",
      name: "nodeB",
      children: [
        {
          type: "placeholder",
          name: "placeholder",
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
    const newType: TreeSpec = { type: "operator", name: "nodeB", children: 1, value: z.string() };
    const newTree = replaceNode(
      JSON.parse(JSON.stringify(sampleTree)),
      [],
      newType,
      specs
    );
    expect(newTree.type).toBe("operator");
    expect(newTree.name).toBe("nodeB");
    expect(newTree.children.length).toBe(1);
    expect(newTree.children[0].type).toBe("placeholder");
    expect(newTree.children[0].name).toBe("placeholder");
  });

  it("should replace a node with the same number and same type of children", () => {
    const newType: TreeSpec = { type: "operator", name: "nodeC", children: 1, value: z.string() };
    const newTree = replaceNode(
      JSON.parse(JSON.stringify(sampleTree)),
      [0],
      newType,
      specs
    );
    expect(newTree.type).toBe("operator");
    expect(newTree.name).toBe("nodeA");
    expect(newTree.children[0].type).toBe("operator");
    expect(newTree.children[0].name).toBe("nodeC");
    expect(newTree.children[0].value).toBe("Node B Value");
    expect(newTree.children[0].children.length).toBe(1);
    expect(newTree.children[0].children[0].type).toBe("literal");
    expect(newTree.children[0].children[0].name).toBe("leaf");
    expect(newTree.children[0].children[0].value).toBe(10);
  });
  it("should replace a node with same number but different type of children", () => {
    const newType: TreeSpec = {
      type: "operator",
      name: "nodeD",
      children: 1,
      value: z.literal("fixed"),
    };
    const newTree = replaceNode(
      JSON.parse(JSON.stringify(sampleTree)),
      [0],
      newType,
      specs
    );
    expect(newTree.type).toBe("operator");
    expect(newTree.name).toBe("nodeA");
    expect(newTree.children[0].type).toBe("operator");
    expect(newTree.children[0].name).toBe("nodeD");
    expect(newTree.children[0].value).toBe("fixed");
    expect(newTree.children[0].children.length).toBe(1);
    expect(newTree.children[0].children[0].type).toBe("placeholder");
    expect(newTree.children[0].children[0].name).toBe("placeholder");
  });
  it("should replace a node with different number of children", () => {
    const newType: TreeSpec = { type: "operator", name: "nodeA", children: 2 };
    const newTree = replaceNode(
      JSON.parse(JSON.stringify(sampleTree)),
      [0],
      newType,
      specs
    );
    expect(newTree.type).toBe("operator");
    expect(newTree.name).toBe("nodeA");
    expect(newTree.children[0].type).toBe("operator");
    expect(newTree.children[0].name).toBe("nodeA");
    expect(newTree.children[0].children.length).toBe(2);
    expect(newTree.children[0].children[0].type).toBe("placeholder");
    expect(newTree.children[0].children[0].name).toBe("placeholder");
    expect(newTree.children[0].children[1].type).toBe("placeholder");
    expect(newTree.children[0].children[1].name).toBe("placeholder");
  });
  it("should replace a leaf node", () => {
    const newType: TreeSpec = { type: "literal", name: "leaf", children: 0, value: z.number() };
    const newTree = replaceNode(
      JSON.parse(JSON.stringify(sampleTree)),
      [1],
      newType,
      specs
    );
    expect(newTree.type).toBe("operator");
    expect(newTree.name).toBe("nodeA");
    expect(newTree.children[1].type).toBe("literal");
    expect(newTree.children[1].name).toBe("leaf");
    expect(newTree.children[1].children.length).toBe(0);
    expect(newTree.children[1].value).toBe(null);
  });
  it("should relace placeholder node", () => {
    const newType: TreeSpec = { type: "literal", name: "leaf", children: 0, value: z.number() };
    const newTree = replaceNode(
      JSON.parse(JSON.stringify(sampleTree)),
      [1, 0],
      newType,
      specs
    );
    expect(newTree.type).toBe("operator");
    expect(newTree.name).toBe("nodeA");
    expect(newTree.children[1].type).toBe("operator");
    expect(newTree.children[1].name).toBe("nodeB");
    expect(newTree.children[1].children.length).toBe(1);
    expect(newTree.children[1].children[0].type).toBe("literal");
    expect(newTree.children[1].children[0].name).toBe("leaf");
    expect(newTree.children[1].children[0].children.length).toBe(0);
    expect(newTree.children[1].children[0].value).toBe(null);
  });
  it("should throw error when spec not found", () => {
    const newType: TreeSpec = { type: "unknown", name: "unknownNode", children: 0 };
    expect(() =>
      replaceNode(JSON.parse(JSON.stringify(sampleTree)), [0], newType, specs)
    ).toThrowError("Spec not found for new type: unknown, name: unknownNode");
  });
  it("should throw error when position info is invalid", () => {
    const newType: TreeSpec = { type: "literal", name: "leaf", children: 0, value: z.number() };
    expect(() =>
      replaceNode(
        JSON.parse(JSON.stringify(sampleTree)),
        [2, 0],
        newType,
        specs
      )
    ).toThrowError("Invalid position: 2");
  });

  it("should throw error when parent constraint does not allow replacement type", () => {
    const testTree: Tree = {
      type: "operator",
      name: "nodeA",
      children: [
        { type: "operator", name: "nodeB", children: [{ type: "placeholder", name: "placeholder", children: [], value: null }], value: null },
      ],
      value: null,
    };

    const constrainedSpecs: TreeSpec[] = [
      { 
        type: "operator", 
        name: "nodeA", 
        children: 1,
        allowedChildTypes: { literal: ["*"] }  // literalのみ許可
      },
      { type: "operator", name: "nodeB", children: 1 },
      { type: "operator", name: "nodeC", children: 1 },
      { type: "literal", name: "leaf", children: 0 },
      { type: "placeholder", name: "placeholder", children: 0 },
    ];

    const newType = constrainedSpecs.find(s => s.name === "nodeC")!;

    expect(() => {
      replaceNode(testTree, [0], newType, constrainedSpecs);
    }).toThrow(/Cannot replace.*with type 'operator'.*parent type 'operator'/);
  });

  it("should throw error when replacement type constraint does not allow parent", () => {
    const testTree: Tree = {
      type: "operator",
      name: "nodeA",
      children: [
        { type: "operator", name: "nodeB", children: [{ type: "placeholder", name: "placeholder", children: [], value: null }], value: null },
      ],
      value: null,
    };

    const constrainedSpecs: TreeSpec[] = [
      { 
        type: "operator", 
        name: "nodeA", 
        children: 1,
      },
      { type: "operator", name: "nodeB", children: 1 },
      { 
        type: "operator", 
        name: "nodeC", 
        children: 1,
        allowedParentTypes: { literal: ["*"] }  // literal親のみ許可
      },
      { type: "literal", name: "leaf", children: 0 },
      { type: "placeholder", name: "placeholder", children: 0 },
    ];

    const newType = constrainedSpecs.find(s => s.name === "nodeC")!;

    expect(() => {
      replaceNode(testTree, [0], newType, constrainedSpecs);
    }).toThrow(/Cannot replace.*with type 'operator'.*parent type 'operator'/);
  });

  it("should successfully replace when constraints are satisfied", () => {
    const testTree: Tree = {
      type: "operator",
      name: "nodeA",
      children: [
        { type: "operator", name: "nodeB", children: [{ type: "placeholder", name: "placeholder", children: [], value: null }], value: null },
      ],
      value: null,
    };

    const constrainedSpecs: TreeSpec[] = [
      { 
        type: "operator", 
        name: "nodeA", 
        children: 1,
        allowedChildTypes: { operator: ["*"] }  // すべてのoperatorを許可
      },
      { type: "operator", name: "nodeB", children: 1 },
      { type: "operator", name: "nodeC", children: 1 },
      { type: "placeholder", name: "placeholder", children: 0 },
    ];

    const newType = constrainedSpecs.find(s => s.name === "nodeC")!;

    expect(() => {
      replaceNode(testTree, [0], newType, constrainedSpecs);
    }).not.toThrow();

    const result = replaceNode(testTree, [0], newType, constrainedSpecs);
    expect(result.children[0].type).toBe("operator");
    expect(result.children[0].name).toBe("nodeC");
  });
});

describe("insertNode", () => {
  it("should insert a node at root", () => {
    const newType: TreeSpec = { type: "operator", name: "nodeA", children: 2 };
    const newTree = insertNode(
      JSON.parse(JSON.stringify(sampleTree)),
      [],
      newType,
      specs
    );
    expect(newTree.type).toBe("operator");
    expect(newTree.name).toBe("nodeA");
    expect(newTree.children.length).toBe(2);
    expect(newTree.value).toBe(null);
    expect(newTree.children[0].type).toBe("operator");
    expect(newTree.children[0].name).toBe("nodeA");
    expect(newTree.children[1].type).toBe("placeholder");
    expect(newTree.children[1].name).toBe("placeholder");
  });
  it("should insert a node at specified position", () => {
    const newType: TreeSpec = { type: "operator", name: "nodeC", children: 1, value: z.string() };
    const newTree = insertNode(
      JSON.parse(JSON.stringify(sampleTree)),
      [0],
      newType,
      specs
    );
    expect(newTree.type).toBe("operator");
    expect(newTree.name).toBe("nodeA");
    expect(newTree.children[0].type).toBe("operator");
    expect(newTree.children[0].name).toBe("nodeC");
    expect(newTree.children[0].children.length).toBe(1);
    expect(newTree.children[0].value).toBe(null);
    expect(newTree.children[0].children[0].type).toBe("operator");
    expect(newTree.children[0].children[0].name).toBe("nodeB");
    expect(newTree.children[0].children[0].value).toBe("Node B Value");
    expect(newTree.children[0].children[0].children.length).toBe(1);
    expect(newTree.children[0].children[0].children[0].type).toBe("literal");
    expect(newTree.children[0].children[0].children[0].name).toBe("leaf");
    expect(newTree.children[0].children[0].children[0].value).toBe(10);
  });
  it("should insert a relatively deep position", () => {
    const newType: TreeSpec = {
      type: "operator",
      name: "nodeD",
      children: 1,
      value: z.literal("fixed"),
    };
    const newTree = insertNode(
      JSON.parse(JSON.stringify(sampleTree)),
      [1, 0],
      newType,
      specs
    );
    expect(newTree.type).toBe("operator");
    expect(newTree.name).toBe("nodeA");
    expect(newTree.children[1].type).toBe("operator");
    expect(newTree.children[1].name).toBe("nodeB");
    expect(newTree.children[1].children.length).toBe(1);
    expect(newTree.children[1].children[0].type).toBe("operator");
    expect(newTree.children[1].children[0].name).toBe("nodeD");
    expect(newTree.children[1].children[0].value).toBe("fixed");
    expect(newTree.children[1].children[0].children.length).toBe(1);
    expect(newTree.children[1].children[0].children[0].type).toBe(
      "placeholder"
    );
    expect(newTree.children[1].children[0].children[0].name).toBe(
      "placeholder"
    );
  });
  it("should throw error when inserting a leaf node", () => {
    const newType: TreeSpec = { type: "literal", name: "leaf", children: 0, value: z.number() };
    expect(() =>
      insertNode(JSON.parse(JSON.stringify(sampleTree)), [], newType, specs)
    ).toThrowError("Cannot insert a leaf node");
  });

  it("should throw error when parent constraint does not allow child type", () => {
    const testTree: Tree = {
      type: "operator",
      name: "nodeA",
      children: [
        { type: "placeholder", name: "placeholder", children: [], value: null },
      ],
      value: null,
    };

    const constrainedSpecs: TreeSpec[] = [
      { 
        type: "operator", 
        name: "nodeA", 
        children: 1,
        allowedChildTypes: { literal: ["*"] }  // literalのみ許可
      },
      { type: "operator", name: "nodeB", children: 1 },
      { type: "literal", name: "leaf", children: 0 },
      { type: "placeholder", name: "placeholder", children: 0 },
    ];

    const newType = constrainedSpecs.find(s => s.name === "nodeB")!;

    expect(() => {
      insertNode(testTree, [0], newType, constrainedSpecs);
    }).toThrow(/Cannot insert child type 'operator'.*parent type 'operator'/);
  });

  it("should throw error when child constraint does not allow parent type", () => {
    const testTree: Tree = {
      type: "operator",
      name: "nodeA",
      children: [
        { type: "placeholder", name: "placeholder", children: [], value: null },
      ],
      value: null,
    };

    const constrainedSpecs: TreeSpec[] = [
      { 
        type: "operator", 
        name: "nodeA", 
        children: 1,
      },
      { 
        type: "operator", 
        name: "nodeB", 
        children: 1,
        allowedParentTypes: { literal: ["*"] }  // literal親のみ許可
      },
      { type: "literal", name: "leaf", children: 0 },
      { type: "placeholder", name: "placeholder", children: 0 },
    ];

    const newType = constrainedSpecs.find(s => s.name === "nodeB")!;

    expect(() => {
      insertNode(testTree, [0], newType, constrainedSpecs);
    }).toThrow(/Cannot insert child type 'operator'.*parent type 'operator'/);
  });

  it("should successfully insert when constraints are satisfied", () => {
    const testTree: Tree = {
      type: "operator",
      name: "nodeA",
      children: [
        { type: "placeholder", name: "placeholder", children: [], value: null },
      ],
      value: null,
    };

    const constrainedSpecs: TreeSpec[] = [
      { 
        type: "operator", 
        name: "nodeA", 
        children: 1,
        allowedChildTypes: { operator: ["*"] }  // すべてのoperatorを許可
      },
      { type: "operator", name: "nodeB", children: 1 },
      { type: "placeholder", name: "placeholder", children: 0 },
    ];

    const newType = constrainedSpecs.find(s => s.name === "nodeB")!;

    expect(() => {
      insertNode(testTree, [0], newType, constrainedSpecs);
    }).not.toThrow();

    const result = insertNode(testTree, [0], newType, constrainedSpecs);
    expect(result.children[0].type).toBe("operator");
    expect(result.children[0].name).toBe("nodeB");
  });
});

describe("deleteNode", () => {
  it("should delete root node", () => {
    const newTree = deleteNode(JSON.parse(JSON.stringify(sampleTree)), []);
    expect(newTree.type).toBe("placeholder");
    expect(newTree.name).toBe("placeholder");
    expect(newTree.children.length).toBe(0);
    expect(newTree.value).toBe(null);
  });
  it("should delete a node at specified position", () => {
    const newTree = deleteNode(JSON.parse(JSON.stringify(sampleTree)), [1]);
    expect(newTree.type).toBe("operator");
    expect(newTree.name).toBe("nodeA");
    expect(newTree.children[0].type).toBe("operator");
    expect(newTree.children[0].name).toBe("nodeB");
    expect(newTree.children[0].value).toBe("Node B Value");
    expect(newTree.children[0].children.length).toBe(1);
    expect(newTree.children[1].type).toBe("placeholder");
    expect(newTree.children[1].name).toBe("placeholder");
    expect(newTree.children[1].children.length).toBe(0);
    expect(newTree.children[1].value).toBe(null);
  });
  it("should delete a relatively deep node", () => {
    const newTree = deleteNode(JSON.parse(JSON.stringify(sampleTree)), [0, 0]);
    expect(newTree.type).toBe("operator");
    expect(newTree.name).toBe("nodeA");
    expect(newTree.children[0].type).toBe("operator");
    expect(newTree.children[0].name).toBe("nodeB");
    expect(newTree.children[0].children.length).toBe(1);
    expect(newTree.children[0].children[0].type).toBe("placeholder");
    expect(newTree.children[0].children[0].name).toBe("placeholder");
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
    expect(newTree.type).toBe("operator");
    expect(newTree.name).toBe("nodeA");
    expect(newTree.children[0].type).toBe("operator");
    expect(newTree.children[0].name).toBe("nodeB");
    expect(newTree.children[0].value).toBe("Updated Value");
    expect(newTree.children[0].children.length).toBe(1);
    expect(newTree.children[0].children[0].type).toBe("literal");
    expect(newTree.children[0].children[0].name).toBe("leaf");
    expect(newTree.children[0].children[0].value).toBe(10);
  });

  it("should update value of number value", () => {
    const newTree = updateNodeValue(
      JSON.parse(JSON.stringify(sampleTree)),
      [0, 0],
      42,
      specs
    );
    expect(newTree.type).toBe("operator");
    expect(newTree.name).toBe("nodeA");
    expect(newTree.children[0].type).toBe("operator");
    expect(newTree.children[0].name).toBe("nodeB");
    expect(newTree.children[0].value).toBe("Node B Value");
    expect(newTree.children[0].children.length).toBe(1);
    expect(newTree.children[0].children[0].type).toBe("literal");
    expect(newTree.children[0].children[0].name).toBe("leaf");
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
    ).toThrowError("Invalid value for type operator");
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
    ).toThrowError("Spec not found for type: operator, name: nodeB");
  });
  it("should throw error when node does not support value update", () => {
    expect(() =>
      updateNodeValue(
        JSON.parse(JSON.stringify(sampleTree)),
        [],
        "Value",
        specs
      )
    ).toThrowError("Type operator does not support value update");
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

  it("should correctly handle type/name separation in array transformation", () => {
    // Verify that both type and name are correctly used in tree transformation
    const testTree: Tree = {
      type: "root",
      name: "program",
      children: [
        {
          type: "conditional_operator",
          name: "and",
          children: [
            { type: "literal", name: "bool", children: [], value: true },
            { type: "literal", name: "bool", children: [], value: false },
          ],
          value: null,
        },
      ],
      value: null,
    };

    const testSpecs: TreeSpec[] = [
      { type: "root", name: "program", children: 1 },
      { type: "conditional_operator", name: "and", children: 2 },
      { type: "conditional_operator", name: "or", children: 2 },
      { type: "literal", name: "bool", children: 0, value: z.literal(true) },
      { type: "literal", name: "number", children: 0, value: z.number() },
    ];

    const result = transformTreeToArray(testTree, testSpecs);

    // Verify node names appear in the output
    expect(result.some((node) => node.text === "and")).toBe(true);
    expect(result.some((node) => node.text === "bool")).toBe(true);

    // Verify structure is maintained
    expect(result.find((node) => node.text === "program")).toBeDefined();
    expect(result.find((node) => node.text === "and")).toBeDefined();
  });

  it("should work correctly with TreeSpec containing type constraints", () => {
    // Verify transformTreeToArray works with TreeSpecs that have type constraints
    const constrainedTree: Tree = {
      type: "root",
      name: "root",
      children: [
        {
          type: "operator",
          name: "op1",
          children: [
            { type: "literal", name: "number", children: [], value: 42 },
            { type: "literal", name: "number", children: [], value: 10 },
          ],
          value: null,
        },
      ],
      value: null,
    };

    const constrainedSpecs: TreeSpec[] = [
      {
        type: "root",
        name: "root",
        children: 1,
        allowedChildTypes: { operator: ["*"] },
      },
      {
        type: "operator",
        name: "op1",
        children: 2,
        allowedChildTypes: { literal: ["*"] },
        allowedParentTypes: { root: ["*"] },
      },
      {
        type: "literal",
        name: "number",
        children: 0,
        value: z.number(),
        allowedParentTypes: { operator: ["*"] },
      },
    ];

    // Should not throw and produce valid output despite type constraints
    expect(() => {
      transformTreeToArray(constrainedTree, constrainedSpecs);
    }).not.toThrow();

    const result = transformTreeToArray(constrainedTree, constrainedSpecs);

    // Verify output structure
    expect(result).toBeDefined();
    expect(Array.isArray(result)).toBe(true);
    expect(result.length).toBeGreaterThan(0);

    // Verify node names are present
    expect(result.some((node) => node.text === "root")).toBe(true);
    expect(result.some((node) => node.text === "op1")).toBe(true);
    expect(result.some((node) => node.text === "number")).toBe(true);
  });

  it("should handle deep nested structures with type/name", () => {
    const deepTree: Tree = {
      type: "root",
      name: "root",
      children: [
        {
          type: "level1",
          name: "l1",
          children: [
            {
              type: "level2",
              name: "l2",
              children: [
                {
                  type: "level3",
                  name: "l3",
                  children: [],
                  value: null,
                },
              ],
              value: null,
            },
          ],
          value: null,
        },
      ],
      value: null,
    };

    const deepSpecs: TreeSpec[] = [
      { type: "root", name: "root", children: 1 },
      { type: "level1", name: "l1", children: 1 },
      { type: "level2", name: "l2", children: 1 },
      { type: "level3", name: "l3", children: 0 },
    ];

    const result = transformTreeToArray(deepTree, deepSpecs);

    // Verify all levels are represented
    expect(result.some((node) => node.text === "root")).toBe(true);
    expect(result.some((node) => node.text === "l1")).toBe(true);
    expect(result.some((node) => node.text === "l2")).toBe(true);
    expect(result.some((node) => node.text === "l3")).toBe(true);

    // Verify position tracking is correct
    expect(result.find((node) => node.text === "root" && node.pos.length === 0)).toBeDefined();
    expect(result.find((node) => node.text === "l1" && node.pos.length === 1)).toBeDefined();
    expect(result.find((node) => node.text === "l2" && node.pos.length === 2)).toBeDefined();
    expect(result.find((node) => node.text === "l3" && node.pos.length === 3)).toBeDefined();
  });

  it("should correctly display values with type/name nodes", () => {
    const valueTree: Tree = {
      type: "root",
      name: "expression",
      children: [
        { type: "literal", name: "string", children: [], value: "hello" },
        { type: "literal", name: "number", children: [], value: 123 },
        { type: "literal", name: "boolean", children: [], value: true },
      ],
      value: null,
    };

    const valueSpecs: TreeSpec[] = [
      { type: "root", name: "expression", children: 3 },
      { type: "literal", name: "string", children: 0, value: z.string() },
      { type: "literal", name: "number", children: 0, value: z.number() },
      { type: "literal", name: "boolean", children: 0, value: z.literal(true) },
    ];

    const result = transformTreeToArray(valueTree, valueSpecs);

    // Verify values are correctly displayed
    expect(result.some((node) => node.text === "hello")).toBe(true);
    expect(result.some((node) => node.text === "123")).toBe(true);
    expect(result.some((node) => node.text === "true")).toBe(true);

    // Verify type names are also displayed
    expect(result.some((node) => node.text === "string")).toBe(true);
    expect(result.some((node) => node.text === "number")).toBe(true);
    expect(result.some((node) => node.text === "boolean")).toBe(true);
  });

  it("should assign colors based on TreeSpec with type/name", () => {
    const colorTree: Tree = {
      type: "root",
      name: "root",
      children: [
        { type: "typeA", name: "nodeA", children: [], value: null },
        { type: "typeB", name: "nodeB", children: [], value: null },
      ],
      value: null,
    };

    const colorSpecs: TreeSpec[] = [
      { type: "root", name: "root", children: 2, color: [255, 0, 0] },
      { type: "typeA", name: "nodeA", children: 0, color: [0, 255, 0] },
      { type: "typeB", name: "nodeB", children: 0, color: [0, 0, 255] },
    ];

    const result = transformTreeToArray(colorTree, colorSpecs);

    // Verify custom colors are applied
    const rootNodes = result.filter((node) => node.text === "root");
    expect(rootNodes.length).toBeGreaterThan(0);
    expect(rootNodes[0].color).toEqual([255, 0, 0]);

    const nodeANodes = result.filter((node) => node.text === "nodeA");
    expect(nodeANodes.length).toBeGreaterThan(0);
    expect(nodeANodes[0].color).toEqual([0, 255, 0]);

    const nodeBNodes = result.filter((node) => node.text === "nodeB");
    expect(nodeBNodes.length).toBeGreaterThan(0);
    expect(nodeBNodes[0].color).toEqual([0, 0, 255]);
  });
});

describe("findSpec", () => {
  it("should find spec by type and name", () => {
    const spec = findSpec("operator", "nodeA", specs);
    expect(spec).toEqual({ type: "operator", name: "nodeA", children: 2 });
  });

  it("should find spec with value", () => {
    const spec = findSpec("operator", "nodeB", specs);
    expect(spec).toBeDefined();
    expect(spec?.type).toBe("operator");
    expect(spec?.name).toBe("nodeB");
    expect(spec?.children).toBe(1);
  });

  it("should return undefined when spec not found", () => {
    const spec = findSpec("unknown", "unknown", specs);
    expect(spec).toBeUndefined();
  });

  it("should handle placeholder spec", () => {
    const spec = findSpec("placeholder", "placeholder", specs);
    expect(spec).toBeDefined();
    expect(spec?.type).toBe("placeholder");
    expect(spec?.name).toBe("placeholder");
  });
});

describe("isChildAllowed", () => {
  const constrainedSpecs: TreeSpec[] = [
    {
      type: "conditional_operator",
      name: "and",
      children: 2,
      allowedChildTypes: {
        conditional_operator: ["and", "or"],
        literal: ["*"],
      },
    },
    {
      type: "conditional_operator",
      name: "or",
      children: 2,
      allowedParentTypes: {
        conditional_operator: ["and"],
      },
    },
    {
      type: "literal",
      name: "number",
      children: 0,
      value: z.number(),
    },
    {
      type: "arithmetic_operator",
      name: "plus",
      children: 2,
    },
  ];

  it("should allow child when parent allowedChildTypes permits it", () => {
    const result = isChildAllowed(
      "conditional_operator",
      "and",
      "conditional_operator",
      "and",
      constrainedSpecs
    );
    expect(result).toBe(true);
  });

  it("should allow child with wildcard name", () => {
    const result = isChildAllowed(
      "conditional_operator",
      "and",
      "literal",
      "number",
      constrainedSpecs
    );
    expect(result).toBe(true);
  });

  it("should reject child when parent allowedChildTypes does not permit it", () => {
    const result = isChildAllowed(
      "conditional_operator",
      "and",
      "arithmetic_operator",
      "plus",
      constrainedSpecs
    );
    expect(result).toBe(false);
  });

  it("should reject child when child allowedParentTypes does not permit it", () => {
    const result = isChildAllowed(
      "arithmetic_operator",
      "plus",
      "conditional_operator",
      "or",
      constrainedSpecs
    );
    expect(result).toBe(false);
  });

  it("should allow when both parent and child constraints permit", () => {
    const result = isChildAllowed(
      "conditional_operator",
      "and",
      "conditional_operator",
      "or",
      constrainedSpecs
    );
    expect(result).toBe(true);
  });

  it("should allow when no constraints defined (default behavior)", () => {
    const result = isChildAllowed(
      "arithmetic_operator",
      "plus",
      "literal",
      "number",
      constrainedSpecs
    );
    expect(result).toBe(true);
  });

  it("should support wildcard type level", () => {
    const wildcardSpecs: TreeSpec[] = [
      {
        type: "root",
        name: "root",
        children: 1,
        allowedChildTypes: {
          "*": ["*"],
        },
      },
      {
        type: "any",
        name: "any",
        children: 0,
      },
    ];

    const result = isChildAllowed(
      "root",
      "root",
      "any",
      "any",
      wildcardSpecs
    );
    expect(result).toBe(true);
  });

  it("should reject when name not in allowed list", () => {
    const result = isChildAllowed(
      "conditional_operator",
      "and",
      "conditional_operator",
      "not",
      constrainedSpecs
    );
    expect(result).toBe(false);
  });
});

describe("validateInsertConstraint", () => {
  const constrainedSpecs: TreeSpec[] = [
    {
      type: "conditional_operator",
      name: "and",
      children: 2,
      allowedChildTypes: {
        conditional_operator: ["and", "or"],
        literal: ["*"],
      },
    },
    {
      type: "conditional_operator",
      name: "or",
      children: 2,
      allowedParentTypes: {
        conditional_operator: ["and"],
      },
    },
    {
      type: "literal",
      name: "number",
      children: 0,
      value: z.number(),
    },
    {
      type: "arithmetic_operator",
      name: "plus",
      children: 2,
    },
  ];

  const testTree: Tree = {
    type: "conditional_operator",
    name: "and",
    children: [
      {
        type: "literal",
        name: "number",
        children: [],
        value: 42,
      },
      {
        type: "placeholder",
        name: "placeholder",
        children: [],
        value: null,
      },
    ],
    value: null,
  };

  it("should not throw when constraint is satisfied", () => {
    const newType: TreeSpec = {
      type: "conditional_operator",
      name: "or",
      children: 2,
    };

    expect(() => {
      validateInsertConstraint(testTree, [0], newType, constrainedSpecs);
    }).not.toThrow();
  });

  it("should throw when parent does not allow child type", () => {
    const newType: TreeSpec = {
      type: "arithmetic_operator",
      name: "plus",
      children: 2,
    };

    expect(() => {
      validateInsertConstraint(testTree, [0], newType, constrainedSpecs);
    }).toThrow(/Type constraint violation/);
  });

  it("should throw when child does not allow parent type", () => {
    const parentTree: Tree = {
      type: "arithmetic_operator",
      name: "plus",
      children: [
        {
          type: "placeholder",
          name: "placeholder",
          children: [],
          value: null,
        },
        {
          type: "placeholder",
          name: "placeholder",
          children: [],
          value: null,
        },
      ],
      value: null,
    };

    const newType: TreeSpec = {
      type: "conditional_operator",
      name: "or",
      children: 2,
    };

    expect(() => {
      validateInsertConstraint(parentTree, [0], newType, constrainedSpecs);
    }).toThrow(/Type constraint violation/);
  });

  it("should include detailed error message with parent and child info", () => {
    const newType: TreeSpec = {
      type: "arithmetic_operator",
      name: "plus",
      children: 2,
    };

    expect(() => {
      validateInsertConstraint(testTree, [0], newType, constrainedSpecs);
    }).toThrow(/parent type 'conditional_operator'/);
    expect(() => {
      validateInsertConstraint(testTree, [0], newType, constrainedSpecs);
    }).toThrow(/name: 'and'/);
    expect(() => {
      validateInsertConstraint(testTree, [0], newType, constrainedSpecs);
    }).toThrow(/child type 'arithmetic_operator'/);
    expect(() => {
      validateInsertConstraint(testTree, [0], newType, constrainedSpecs);
    }).toThrow(/name: 'plus'/);
  });

  it("should allow when no constraints defined (default behavior)", () => {
    const unconstrained: TreeSpec[] = [
      { type: "any", name: "any", children: 1 },
      { type: "other", name: "other", children: 1 },
    ];

    const tree: Tree = {
      type: "any",
      name: "any",
      children: [
        {
          type: "placeholder",
          name: "placeholder",
          children: [],
          value: null,
        },
      ],
      value: null,
    };

    const newType: TreeSpec = { type: "other", name: "other", children: 1 };

    expect(() => {
      validateInsertConstraint(tree, [0], newType, unconstrained);
    }).not.toThrow();
  });

  it("should validate at root position", () => {
    const newType: TreeSpec = {
      type: "conditional_operator",
      name: "and",
      children: 2,
    };

    // Root has no parent, so validation should pass (placeholder parent allows all)
    expect(() => {
      validateInsertConstraint(testTree, [], newType, constrainedSpecs);
    }).not.toThrow();
  });

  it("should allow wildcard at type level (*)", () => {
    const wildcardTree: Tree = {
      type: "root",
      name: "root",
      children: [
        { type: "placeholder", name: "placeholder", children: [], value: null },
      ],
      value: null,
    };

    const wildcardSpecs: TreeSpec[] = [
      {
        type: "root",
        name: "root",
        children: 1,
        allowedChildTypes: { "*": ["specific"] },  // すべてのtypeのspecific nameを許可
      },
      {
        type: "any_type",
        name: "specific",
        children: 1,
      },
      {
        type: "other_type",
        name: "specific",
        children: 1,
      },
    ];

    const newType = wildcardSpecs.find(s => s.type === "any_type")!;

    expect(() => {
      validateInsertConstraint(wildcardTree, [0], newType, wildcardSpecs);
    }).not.toThrow();
  });

  it("should allow wildcard at name level (type: [*])", () => {
    const wildcardTree: Tree = {
      type: "root",
      name: "root",
      children: [
        { type: "placeholder", name: "placeholder", children: [], value: null },
      ],
      value: null,
    };

    const wildcardSpecs: TreeSpec[] = [
      {
        type: "root",
        name: "root",
        children: 1,
        allowedChildTypes: { specific_type: ["*"] },  // specific_typeのすべてのnameを許可
      },
      {
        type: "specific_type",
        name: "any_name",
        children: 1,
      },
      {
        type: "specific_type",
        name: "other_name",
        children: 1,
      },
    ];

    const newType = wildcardSpecs.find(s => s.name === "any_name")!;

    expect(() => {
      validateInsertConstraint(wildcardTree, [0], newType, wildcardSpecs);
    }).not.toThrow();
  });

  it("should allow full wildcard (both type and name: {*: [*]})", () => {
    const wildcardTree: Tree = {
      type: "root",
      name: "root",
      children: [
        { type: "placeholder", name: "placeholder", children: [], value: null },
      ],
      value: null,
    };

    const wildcardSpecs: TreeSpec[] = [
      {
        type: "root",
        name: "root",
        children: 1,
        allowedChildTypes: { "*": ["*"] },  // すべてのtype/nameを許可
      },
      {
        type: "any_type",
        name: "any_name",
        children: 1,
      },
      {
        type: "other_type",
        name: "other_name",
        children: 1,
      },
    ];

    const newType = wildcardSpecs.find(s => s.type === "any_type")!;

    expect(() => {
      validateInsertConstraint(wildcardTree, [0], newType, wildcardSpecs);
    }).not.toThrow();
  });

  it("should reject when wildcard constraint fails (child's allowedParentTypes)", () => {
    const wildcardTree: Tree = {
      type: "root",
      name: "root",
      children: [
        { type: "placeholder", name: "placeholder", children: [], value: null },
      ],
      value: null,
    };

    const wildcardSpecs: TreeSpec[] = [
      {
        type: "root",
        name: "root",
        children: 1,
        allowedChildTypes: { "*": ["*"] },  // 親は全て許可
      },
      {
        type: "restricted_child",
        name: "child",
        children: 1,
        allowedParentTypes: { specific_parent: ["*"] },  // 特定の親のみ許可
      },
    ];

    const newType = wildcardSpecs.find(s => s.name === "child")!;

    expect(() => {
      validateInsertConstraint(wildcardTree, [0], newType, wildcardSpecs);
    }).toThrow(/Type constraint violation/);
  });
});

describe("validateReplaceConstraint", () => {
  it("should not throw when constraint is satisfied", () => {
    // 親: operator/nodeA (children: 2)
    // 現在のノード: operator/nodeB (children: 1)
    // 置換後: operator/nodeC (children: 1, 子要素数同じ)
    const testTree: Tree = {
      type: "operator",
      name: "nodeA",
      children: [
        { type: "operator", name: "nodeB", children: [{ type: "literal", name: "leaf", children: [], value: 10 }], value: "value" },
        { type: "placeholder", name: "placeholder", children: [], value: null },
      ],
      value: null,
    };

    const constrainedSpecs: TreeSpec[] = [
      { 
        type: "operator", 
        name: "nodeA", 
        children: 2,
        allowedChildTypes: { operator: ["*"] }  // すべてのoperatorを許可
      },
      { type: "operator", name: "nodeB", children: 1 },
      { type: "operator", name: "nodeC", children: 1 },  // 子要素数同じ
      { type: "literal", name: "leaf", children: 0 },
      { type: "placeholder", name: "placeholder", children: 0 },
    ];

    const newType = constrainedSpecs.find(s => s.name === "nodeC")!;

    expect(() => {
      validateReplaceConstraint(testTree, [0], newType, constrainedSpecs);
    }).not.toThrow();
  });

  it("should throw when parent does not allow replacement type", () => {
    const testTree: Tree = {
      type: "operator",
      name: "nodeA",
      children: [
        { type: "operator", name: "nodeB", children: [{ type: "literal", name: "leaf", children: [], value: 10 }], value: "value" },
        { type: "placeholder", name: "placeholder", children: [], value: null },
      ],
      value: null,
    };

    const constrainedSpecs: TreeSpec[] = [
      { 
        type: "operator", 
        name: "nodeA", 
        children: 2,
        allowedChildTypes: { literal: ["*"] }  // literalのみ許可（operatorは不可）
      },
      { type: "operator", name: "nodeB", children: 1 },
      { type: "operator", name: "nodeC", children: 1 },
      { type: "literal", name: "leaf", children: 0 },
      { type: "placeholder", name: "placeholder", children: 0 },
    ];

    const newType = constrainedSpecs.find(s => s.name === "nodeC")!;

    expect(() => {
      validateReplaceConstraint(testTree, [0], newType, constrainedSpecs);
    }).toThrow(/Cannot replace.*with type 'operator'.*parent type 'operator'/);
  });

  it("should throw when replacement type does not allow parent", () => {
    const testTree: Tree = {
      type: "operator",
      name: "nodeA",
      children: [
        { type: "operator", name: "nodeB", children: [{ type: "literal", name: "leaf", children: [], value: 10 }], value: "value" },
        { type: "placeholder", name: "placeholder", children: [], value: null },
      ],
      value: null,
    };

    const constrainedSpecs: TreeSpec[] = [
      { 
        type: "operator", 
        name: "nodeA", 
        children: 2,
      },
      { type: "operator", name: "nodeB", children: 1 },
      { 
        type: "operator", 
        name: "nodeC", 
        children: 1,
        allowedParentTypes: { literal: ["*"] }  // literal親のみ許可（operatorは不可）
      },
      { type: "literal", name: "leaf", children: 0 },
      { type: "placeholder", name: "placeholder", children: 0 },
    ];

    const newType = constrainedSpecs.find(s => s.name === "nodeC")!;

    expect(() => {
      validateReplaceConstraint(testTree, [0], newType, constrainedSpecs);
    }).toThrow(/Cannot replace.*with type 'operator'.*parent type 'operator'/);
  });

  it("should include detailed error message with parent and replacement info", () => {
    const testTree: Tree = {
      type: "operator",
      name: "nodeA",
      children: [
        { type: "operator", name: "nodeB", children: [{ type: "literal", name: "leaf", children: [], value: 10 }], value: "value" },
      ],
      value: null,
    };

    const constrainedSpecs: TreeSpec[] = [
      { 
        type: "operator", 
        name: "nodeA", 
        children: 1,
        allowedChildTypes: { literal: ["leaf"] }  // literal/leafのみ
      },
      { type: "operator", name: "nodeB", children: 1 },
      { type: "operator", name: "nodeC", children: 1 },
      { type: "literal", name: "leaf", children: 0 },
    ];

    const newType = constrainedSpecs.find(s => s.name === "nodeC")!;

    expect(() => {
      validateReplaceConstraint(testTree, [0], newType, constrainedSpecs);
    }).toThrow(/nodeC.*nodeA.*literal/);
  });

  it("should allow when no constraints defined (default behavior)", () => {
    const testTree: Tree = {
      type: "operator",
      name: "nodeA",
      children: [
        { type: "operator", name: "nodeB", children: [{ type: "placeholder", name: "placeholder", children: [], value: null }], value: "value" },
      ],
      value: null,
    };

    const unconstrained: TreeSpec[] = [
      { type: "operator", name: "nodeA", children: 1 },
      { type: "operator", name: "nodeB", children: 1 },
      { type: "operator", name: "nodeC", children: 1 },
      { type: "placeholder", name: "placeholder", children: 0 },
    ];

    const newType = unconstrained.find(s => s.name === "nodeC")!;

    expect(() => {
      validateReplaceConstraint(testTree, [0], newType, unconstrained);
    }).not.toThrow();
  });

  it("should validate at root position", () => {
    const testTree: Tree = {
      type: "operator",
      name: "nodeA",
      children: [
        { type: "placeholder", name: "placeholder", children: [], value: null },
      ],
      value: null,
    };

    const constrainedSpecs: TreeSpec[] = [
      { type: "operator", name: "nodeA", children: 1 },
      { 
        type: "operator", 
        name: "nodeC", 
        children: 1,
        // ルート位置なので親制約はチェックされない
      },
      { type: "placeholder", name: "placeholder", children: 0 },
    ];

    const newType = constrainedSpecs.find(s => s.name === "nodeC")!;

    expect(() => {
      validateReplaceConstraint(testTree, [], newType, constrainedSpecs);
    }).not.toThrow();
  });

  it("should allow wildcard at type level (*) for replacement", () => {
    const testTree: Tree = {
      type: "root",
      name: "root",
      children: [
        { type: "current", name: "current", children: [{ type: "placeholder", name: "placeholder", children: [], value: null }], value: null },
      ],
      value: null,
    };

    const wildcardSpecs: TreeSpec[] = [
      {
        type: "root",
        name: "root",
        children: 1,
        allowedChildTypes: { "*": ["specific"] },  // すべてのtypeのspecific nameを許可
      },
      {
        type: "current",
        name: "current",
        children: 1,
      },
      {
        type: "new_type",
        name: "specific",
        children: 1,
      },
      { type: "placeholder", name: "placeholder", children: 0 },
    ];

    const newType = wildcardSpecs.find(s => s.type === "new_type")!;

    expect(() => {
      validateReplaceConstraint(testTree, [0], newType, wildcardSpecs);
    }).not.toThrow();
  });

  it("should allow wildcard at name level (type: [*]) for replacement", () => {
    const testTree: Tree = {
      type: "root",
      name: "root",
      children: [
        { type: "specific_type", name: "old_name", children: [{ type: "placeholder", name: "placeholder", children: [], value: null }], value: null },
      ],
      value: null,
    };

    const wildcardSpecs: TreeSpec[] = [
      {
        type: "root",
        name: "root",
        children: 1,
        allowedChildTypes: { specific_type: ["*"] },  // specific_typeのすべてのnameを許可
      },
      {
        type: "specific_type",
        name: "old_name",
        children: 1,
      },
      {
        type: "specific_type",
        name: "new_name",
        children: 1,
      },
      { type: "placeholder", name: "placeholder", children: 0 },
    ];

    const newType = wildcardSpecs.find(s => s.name === "new_name")!;

    expect(() => {
      validateReplaceConstraint(testTree, [0], newType, wildcardSpecs);
    }).not.toThrow();
  });

  it("should allow full wildcard (both type and name: {*: [*]}) for replacement", () => {
    const testTree: Tree = {
      type: "root",
      name: "root",
      children: [
        { type: "any_type", name: "any_name", children: [{ type: "placeholder", name: "placeholder", children: [], value: null }], value: null },
      ],
      value: null,
    };

    const wildcardSpecs: TreeSpec[] = [
      {
        type: "root",
        name: "root",
        children: 1,
        allowedChildTypes: { "*": ["*"] },  // すべてのtype/nameを許可
      },
      {
        type: "any_type",
        name: "any_name",
        children: 1,
      },
      {
        type: "other_type",
        name: "other_name",
        children: 1,
      },
      { type: "placeholder", name: "placeholder", children: 0 },
    ];

    const newType = wildcardSpecs.find(s => s.type === "other_type")!;

    expect(() => {
      validateReplaceConstraint(testTree, [0], newType, wildcardSpecs);
    }).not.toThrow();
  });

  it("should reject replacement when wildcard constraint fails (child's allowedParentTypes)", () => {
    const testTree: Tree = {
      type: "root",
      name: "root",
      children: [
        { type: "current", name: "current", children: [{ type: "placeholder", name: "placeholder", children: [], value: null }], value: null },
      ],
      value: null,
    };

    const wildcardSpecs: TreeSpec[] = [
      {
        type: "root",
        name: "root",
        children: 1,
        allowedChildTypes: { "*": ["*"] },  // 親は全て許可
      },
      {
        type: "current",
        name: "current",
        children: 1,
      },
      {
        type: "restricted_child",
        name: "child",
        children: 1,
        allowedParentTypes: { specific_parent: ["*"] },  // 特定の親のみ許可
      },
      { type: "placeholder", name: "placeholder", children: 0 },
    ];

    const newType = wildcardSpecs.find(s => s.name === "child")!;

    expect(() => {
      validateReplaceConstraint(testTree, [0], newType, wildcardSpecs);
    }).toThrow(/Type constraint violation/);
  });
});

describe("getAllowedChildTypes", () => {
  it("should return allowed child types when parent has no constraints (default behavior)", () => {
    const testTree: Tree = {
      type: "operator",
      name: "nodeA",
      children: [
        { type: "placeholder", name: "placeholder", children: [], value: null },
      ],
      value: null,
    };

    const testSpecs: TreeSpec[] = [
      { type: "operator", name: "nodeA", children: 1 },
      { type: "operator", name: "nodeB", children: 1 },
      { type: "literal", name: "leaf", children: 0 },
      { type: "placeholder", name: "placeholder", children: 0 },
    ];

    const result = getAllowedChildTypes(testTree, [], testSpecs);
    
    // 制約がない場合、すべての型が許可される
    expect(result).toContain("operator");
    expect(result).toContain("literal");
    expect(result).toContain("placeholder");
  });

  it("should return allowed child types based on parent's allowedChildTypes constraint", () => {
    const testTree: Tree = {
      type: "operator",
      name: "nodeA",
      children: [
        { type: "placeholder", name: "placeholder", children: [], value: null },
      ],
      value: null,
    };

    const testSpecs: TreeSpec[] = [
      { 
        type: "operator", 
        name: "nodeA", 
        children: 1,
        allowedChildTypes: { literal: ["*"], operator: ["nodeB"] }  // literalすべてとoperator.nodeBのみ
      },
      { type: "operator", name: "nodeB", children: 1 },
      { type: "operator", name: "nodeC", children: 1 },
      { type: "literal", name: "leaf", children: 0 },
      { type: "placeholder", name: "placeholder", children: 0 },
    ];

    const result = getAllowedChildTypes(testTree, [], testSpecs);
    
    // literalとoperatorが許可される（typeレベルのリスト）
    expect(result).toContain("literal");
    expect(result).toContain("operator");
    expect(result).not.toContain("placeholder");
  });

  it("should apply bidirectional constraint check (child's allowedParentTypes)", () => {
    const testTree: Tree = {
      type: "operator",
      name: "nodeA",
      children: [
        { type: "placeholder", name: "placeholder", children: [], value: null },
      ],
      value: null,
    };

    const testSpecs: TreeSpec[] = [
      { 
        type: "operator", 
        name: "nodeA", 
        children: 1,
        allowedChildTypes: { literal: ["*"], arithmetic: ["*"] }  // literal と arithmetic を許可
      },
      { 
        type: "arithmetic", 
        name: "plus", 
        children: 2,
        allowedParentTypes: { literal: ["*"] }  // literal親のみ許可（operator.nodeAは拒否）
      },
      { 
        type: "arithmetic", 
        name: "minus", 
        children: 2,
        allowedParentTypes: { literal: ["*"] }  // literal親のみ許可（operator.nodeAは拒否）
      },
      { type: "literal", name: "leaf", children: 0 },
    ];

    const result = getAllowedChildTypes(testTree, [], testSpecs);
    
    // arithmetic の全候補が親制約により除外され、arithmetic はリストに含まれない
    // literalは制約を満たすので含まれる
    expect(result).toContain("literal");
    expect(result).not.toContain("arithmetic");
  });

  it("should return empty array for invalid position", () => {
    const testTree: Tree = {
      type: "operator",
      name: "nodeA",
      children: [
        { type: "placeholder", name: "placeholder", children: [], value: null },
      ],
      value: null,
    };

    const testSpecs: TreeSpec[] = [
      { type: "operator", name: "nodeA", children: 1 },
      { type: "placeholder", name: "placeholder", children: 0 },
    ];

    const result = getAllowedChildTypes(testTree, [5, 10], testSpecs);
    
    expect(result).toEqual([]);
  });

  it("should handle wildcard type constraint", () => {
    const testTree: Tree = {
      type: "operator",
      name: "nodeA",
      children: [
        { type: "placeholder", name: "placeholder", children: [], value: null },
      ],
      value: null,
    };

    const testSpecs: TreeSpec[] = [
      { 
        type: "operator", 
        name: "nodeA", 
        children: 1,
        allowedChildTypes: { "*": ["*"] }  // すべてのtype/name許可（明示的）
      },
      { type: "operator", name: "nodeB", children: 1 },
      { type: "literal", name: "leaf", children: 0 },
      { type: "placeholder", name: "placeholder", children: 0 },
    ];

    const result = getAllowedChildTypes(testTree, [], testSpecs);
    
    expect(result).toContain("operator");
    expect(result).toContain("literal");
    expect(result).toContain("placeholder");
  });

  it("should return only types that exist in specs array", () => {
    const testTree: Tree = {
      type: "operator",
      name: "nodeA",
      children: [
        { type: "placeholder", name: "placeholder", children: [], value: null },
      ],
      value: null,
    };

    const testSpecs: TreeSpec[] = [
      { 
        type: "operator", 
        name: "nodeA", 
        children: 1,
        allowedChildTypes: { 
          literal: ["*"], 
          operator: ["*"],
          unknown_type: ["*"]  // specs配列に存在しない型
        }
      },
      { type: "operator", name: "nodeB", children: 1 },
      { type: "literal", name: "leaf", children: 0 },
      { type: "placeholder", name: "placeholder", children: 0 },
    ];

    const result = getAllowedChildTypes(testTree, [], testSpecs);
    
    expect(result).toContain("operator");
    expect(result).toContain("literal");
    expect(result).not.toContain("unknown_type");  // 存在しない型は含まれない
  });

  it("should work with nested positions", () => {
    const testTree: Tree = {
      type: "operator",
      name: "nodeA",
      children: [
        {
          type: "operator",
          name: "nodeB",
          children: [
            { type: "placeholder", name: "placeholder", children: [], value: null },
          ],
          value: null,
        },
      ],
      value: null,
    };

    const testSpecs: TreeSpec[] = [
      { type: "operator", name: "nodeA", children: 1 },
      { 
        type: "operator", 
        name: "nodeB", 
        children: 1,
        allowedChildTypes: { literal: ["*"] }  // literalのみ
      },
      { type: "literal", name: "leaf", children: 0 },
      { type: "placeholder", name: "placeholder", children: 0 },
    ];

    const result = getAllowedChildTypes(testTree, [0], testSpecs);
    
    expect(result).toContain("literal");
    expect(result).not.toContain("operator");
  });
});

describe("getAllowedReplaceTypes", () => {
  it("should return allowed replacement types when no constraints (default behavior)", () => {
    const testTree: Tree = {
      type: "operator",
      name: "nodeA",
      children: [
        {
          type: "operator",
          name: "nodeB",
          children: [
            { type: "placeholder", name: "placeholder", children: [], value: null },
          ],
          value: null,
        },
      ],
      value: null,
    };

    const testSpecs: TreeSpec[] = [
      { type: "operator", name: "nodeA", children: 1 },
      { type: "operator", name: "nodeB", children: 1 },
      { type: "operator", name: "nodeC", children: 1 },
      { type: "literal", name: "leaf", children: 0 },
    ];

    const result = getAllowedReplaceTypes(testTree, [0], testSpecs);
    
    // 子要素数が1のspecのみ（nodeA, nodeB, nodeC）
    expect(result).toHaveLength(3);
    expect(result.map((s: TreeSpec) => s.name)).toContain("nodeA");
    expect(result.map((s: TreeSpec) => s.name)).toContain("nodeB");
    expect(result.map((s: TreeSpec) => s.name)).toContain("nodeC");
    expect(result.map((s: TreeSpec) => s.name)).not.toContain("leaf");  // 子要素数が異なる
  });

  it("should filter by parent's allowedChildTypes constraint", () => {
    const testTree: Tree = {
      type: "operator",
      name: "nodeA",
      children: [
        {
          type: "operator",
          name: "nodeB",
          children: [
            { type: "placeholder", name: "placeholder", children: [], value: null },
          ],
          value: null,
        },
      ],
      value: null,
    };

    const testSpecs: TreeSpec[] = [
      { 
        type: "operator", 
        name: "nodeA", 
        children: 1,
        allowedChildTypes: { operator: ["nodeC"], literal: ["*"] }  // nodeCとliteralのみ
      },
      { type: "operator", name: "nodeB", children: 1 },
      { type: "operator", name: "nodeC", children: 1 },
      { type: "literal", name: "leaf", children: 0 },
    ];

    const result = getAllowedReplaceTypes(testTree, [0], testSpecs);
    
    // nodeCのみ（子要素数1で親制約を満たす）
    expect(result).toHaveLength(1);
    expect(result[0].name).toBe("nodeC");
  });

  it("should filter by child's allowedParentTypes constraint (bidirectional)", () => {
    const testTree: Tree = {
      type: "operator",
      name: "nodeA",
      children: [
        {
          type: "operator",
          name: "nodeB",
          children: [
            { type: "placeholder", name: "placeholder", children: [], value: null },
          ],
          value: null,
        },
      ],
      value: null,
    };

    const testSpecs: TreeSpec[] = [
      { 
        type: "operator", 
        name: "nodeA", 
        children: 1,
      },
      { type: "operator", name: "nodeB", children: 1 },
      { 
        type: "operator", 
        name: "nodeC", 
        children: 1,
        allowedParentTypes: { literal: ["*"] }  // literal親のみ（nodeAは拒否）
      },
      { type: "literal", name: "leaf", children: 0 },
    ];

    const result = getAllowedReplaceTypes(testTree, [0], testSpecs);
    
    // nodeA, nodeBのみ（nodeCは親制約で除外）
    expect(result).toHaveLength(2);
    expect(result.map((s: TreeSpec) => s.name)).toContain("nodeA");
    expect(result.map((s: TreeSpec) => s.name)).toContain("nodeB");
    expect(result.map((s: TreeSpec) => s.name)).not.toContain("nodeC");
  });

  it("should match children count exactly", () => {
    const testTree: Tree = {
      type: "operator",
      name: "nodeA",
      children: [
        {
          type: "operator",
          name: "nodeB",
          children: [
            { type: "placeholder", name: "placeholder", children: [], value: null },
            { type: "placeholder", name: "placeholder", children: [], value: null },
          ],
          value: null,
        },
      ],
      value: null,
    };

    const testSpecs: TreeSpec[] = [
      { type: "operator", name: "nodeA", children: 1 },
      { type: "operator", name: "nodeB", children: 2 },
      { type: "operator", name: "nodeC", children: 2 },
      { type: "operator", name: "nodeD", children: 3 },
      { type: "literal", name: "leaf", children: 0 },
    ];

    const result = getAllowedReplaceTypes(testTree, [0], testSpecs);
    
    // 子要素数2のspecのみ（nodeB, nodeC）
    expect(result).toHaveLength(2);
    expect(result.map((s: TreeSpec) => s.name)).toContain("nodeB");
    expect(result.map((s: TreeSpec) => s.name)).toContain("nodeC");
    expect(result.map((s: TreeSpec) => s.name)).not.toContain("nodeA");  // 子要素数が異なる
    expect(result.map((s: TreeSpec) => s.name)).not.toContain("nodeD");  // 子要素数が異なる
  });

  it("should return empty array for invalid position", () => {
    const testTree: Tree = {
      type: "operator",
      name: "nodeA",
      children: [
        { type: "placeholder", name: "placeholder", children: [], value: null },
      ],
      value: null,
    };

    const testSpecs: TreeSpec[] = [
      { type: "operator", name: "nodeA", children: 1 },
    ];

    const result = getAllowedReplaceTypes(testTree, [5, 10], testSpecs);
    
    expect(result).toEqual([]);
  });

  it("should work at root position (no parent constraints)", () => {
    const testTree: Tree = {
      type: "operator",
      name: "nodeA",
      children: [
        { type: "placeholder", name: "placeholder", children: [], value: null },
      ],
      value: null,
    };

    const testSpecs: TreeSpec[] = [
      { type: "operator", name: "nodeA", children: 1 },
      { type: "operator", name: "nodeB", children: 1 },
      { type: "operator", name: "nodeC", children: 1 },
    ];

    const result = getAllowedReplaceTypes(testTree, [], testSpecs);
    
    // ルート位置では親制約なし、子要素数1のすべて
    expect(result).toHaveLength(3);
    expect(result.map((s: TreeSpec) => s.name)).toContain("nodeA");
    expect(result.map((s: TreeSpec) => s.name)).toContain("nodeB");
    expect(result.map((s: TreeSpec) => s.name)).toContain("nodeC");
  });

  it("should handle wildcard constraints", () => {
    const testTree: Tree = {
      type: "operator",
      name: "nodeA",
      children: [
        {
          type: "operator",
          name: "nodeB",
          children: [
            { type: "placeholder", name: "placeholder", children: [], value: null },
          ],
          value: null,
        },
      ],
      value: null,
    };

    const testSpecs: TreeSpec[] = [
      { 
        type: "operator", 
        name: "nodeA", 
        children: 1,
        allowedChildTypes: { "*": ["*"] }  // すべて許可
      },
      { type: "operator", name: "nodeB", children: 1 },
      { type: "operator", name: "nodeC", children: 1 },
      { type: "literal", name: "leaf", children: 0 },
    ];

    const result = getAllowedReplaceTypes(testTree, [0], testSpecs);
    
    // 子要素数1のすべて（nodeA, nodeB, nodeC）
    expect(result).toHaveLength(3);
    expect(result.map((s: TreeSpec) => s.name)).toContain("nodeA");
    expect(result.map((s: TreeSpec) => s.name)).toContain("nodeB");
    expect(result.map((s: TreeSpec) => s.name)).toContain("nodeC");
  });

  it("should apply both parent and child constraints", () => {
    const testTree: Tree = {
      type: "operator",
      name: "nodeA",
      children: [
        {
          type: "operator",
          name: "nodeB",
          children: [
            { type: "placeholder", name: "placeholder", children: [], value: null },
          ],
          value: null,
        },
      ],
      value: null,
    };

    const testSpecs: TreeSpec[] = [
      { 
        type: "operator", 
        name: "nodeA", 
        children: 1,
        allowedChildTypes: { operator: ["*"], literal: ["*"] }
      },
      { type: "operator", name: "nodeB", children: 1 },
      { 
        type: "operator", 
        name: "nodeC", 
        children: 1,
        allowedParentTypes: { literal: ["*"] }  // literal親のみ
      },
      { 
        type: "operator", 
        name: "nodeD", 
        children: 1,
        allowedParentTypes: { operator: ["*"] }  // operator親OK
      },
    ];

    const result = getAllowedReplaceTypes(testTree, [0], testSpecs);
    
    // nodeA（制約なし）、nodeB（制約なし）、nodeD（operator親許可）
    expect(result).toHaveLength(3);
    expect(result.map((s: TreeSpec) => s.name)).toContain("nodeA");
    expect(result.map((s: TreeSpec) => s.name)).toContain("nodeB");
    expect(result.map((s: TreeSpec) => s.name)).toContain("nodeD");
    expect(result.map((s: TreeSpec) => s.name)).not.toContain("nodeC");  // 親制約で除外
  });
});

describe("validateSpecDefinitions", () => {
  it("should return valid for correct spec definitions", () => {
    const validSpecs: TreeSpec[] = [
      { 
        type: "operator", 
        name: "nodeA", 
        children: 1,
        allowedChildTypes: { operator: ["nodeB"], literal: ["*"] }
      },
      { 
        type: "operator", 
        name: "nodeB", 
        children: 1,
        allowedParentTypes: { operator: ["*"] }
      },
      { type: "literal", name: "leaf", children: 0 },
    ];

    const result = validateSpecDefinitions(validSpecs);
    
    expect(result.valid).toBe(true);
  });

  it("should detect circular reference (2-node cycle)", () => {
    const circularSpecs: TreeSpec[] = [
      { 
        type: "typeA", 
        name: "nodeA", 
        children: 1,
        allowedChildTypes: { typeB: ["*"] }
      },
      { 
        type: "typeB", 
        name: "nodeB", 
        children: 1,
        allowedChildTypes: { typeA: ["*"] }
      },
    ];

    const result = validateSpecDefinitions(circularSpecs);
    
    expect(result.valid).toBe(false);
    if (!result.valid) {
      expect(result.errors).toHaveLength(1);
      expect(result.errors[0].type).toBe("circular_reference");
      expect(result.errors[0].path).toEqual(expect.arrayContaining(["typeA", "typeB"]));
    }
  });

  it("should detect circular reference (3-node cycle)", () => {
    const circularSpecs: TreeSpec[] = [
      { 
        type: "typeA", 
        name: "nodeA", 
        children: 1,
        allowedChildTypes: { typeB: ["*"] }
      },
      { 
        type: "typeB", 
        name: "nodeB", 
        children: 1,
        allowedChildTypes: { typeC: ["*"] }
      },
      { 
        type: "typeC", 
        name: "nodeC", 
        children: 1,
        allowedChildTypes: { typeA: ["*"] }
      },
    ];

    const result = validateSpecDefinitions(circularSpecs);
    
    expect(result.valid).toBe(false);
    if (!result.valid) {
      expect(result.errors.length).toBeGreaterThan(0);
      expect(result.errors[0].type).toBe("circular_reference");
      expect(result.errors[0].path?.length).toBeGreaterThan(2);
    }
  });

  it("should detect invalid type reference", () => {
    const invalidSpecs: TreeSpec[] = [
      { 
        type: "operator", 
        name: "nodeA", 
        children: 1,
        allowedChildTypes: { unknownType: ["*"] }  // 存在しない型
      },
      { type: "operator", name: "nodeB", children: 1 },
    ];

    const result = validateSpecDefinitions(invalidSpecs);
    
    expect(result.valid).toBe(false);
    if (!result.valid) {
      expect(result.errors.length).toBeGreaterThan(0);
      expect(result.errors[0].type).toBe("invalid_reference");
      expect(result.errors[0].message).toContain("unknownType");
    }
  });

  it("should detect constraint conflict (asymmetric constraints)", () => {
    const conflictSpecs: TreeSpec[] = [
      { 
        type: "typeA", 
        name: "nodeA", 
        children: 1,
        allowedChildTypes: { typeB: ["*"] }  // typeB を許可
      },
      { 
        type: "typeB", 
        name: "nodeB", 
        children: 1,
        allowedParentTypes: { typeC: ["*"] }  // typeA を拒否（typeC のみ許可）
      },
      { type: "typeC", name: "nodeC", children: 1 },
    ];

    const result = validateSpecDefinitions(conflictSpecs);
    
    expect(result.valid).toBe(false);
    if (!result.valid) {
      expect(result.errors.length).toBeGreaterThan(0);
      expect(result.errors[0].type).toBe("constraint_conflict");
    }
  });

  it("should allow self-referencing types (non-circular)", () => {
    const selfRefSpecs: TreeSpec[] = [
      { 
        type: "operator", 
        name: "nodeA", 
        children: 1,
        allowedChildTypes: { operator: ["*"] }  // 自分と同じtypeを許可
      },
      { type: "literal", name: "leaf", children: 0 },
    ];

    const result = validateSpecDefinitions(selfRefSpecs);
    
    // 自己参照は循環参照ではない（ツリー構造として有効）
    expect(result.valid).toBe(true);
  });

  it("should handle wildcard constraints correctly", () => {
    const wildcardSpecs: TreeSpec[] = [
      { 
        type: "operator", 
        name: "nodeA", 
        children: 1,
        allowedChildTypes: { "*": ["*"] }  // すべて許可
      },
      { type: "operator", name: "nodeB", children: 1 },
      { type: "literal", name: "leaf", children: 0 },
    ];

    const result = validateSpecDefinitions(wildcardSpecs);
    
    expect(result.valid).toBe(true);
  });

  it("should provide detailed error information for circular references", () => {
    const circularSpecs: TreeSpec[] = [
      { 
        type: "typeA", 
        name: "nodeA", 
        children: 1,
        allowedChildTypes: { typeB: ["*"] }
      },
      { 
        type: "typeB", 
        name: "nodeB", 
        children: 1,
        allowedChildTypes: { typeA: ["*"] }
      },
    ];

    const result = validateSpecDefinitions(circularSpecs);
    
    expect(result.valid).toBe(false);
    if (!result.valid) {
      expect(result.errors[0].message).toBeTruthy();
      expect(result.errors[0].path).toBeDefined();
      expect(result.errors[0].details).toBeDefined();
    }
  });
});

describe("Integration Tests: insertNode/replaceNode with Type Constraints", () => {
  it("should successfully replace with types from getAllowedReplaceTypes", () => {
    // Setup: Create a tree with constraints
    const testTree: Tree = {
      type: "root",
      name: "root",
      children: [
        {
          type: "operator",
          name: "current",
          children: [
            { type: "placeholder", name: "placeholder", children: [], value: null },
          ],
          value: null,
        },
      ],
      value: null,
    };

    const constrainedSpecs: TreeSpec[] = [
      {
        type: "root",
        name: "root",
        children: 1,
        allowedChildTypes: { operator: ["*"], literal: ["*"] },
      },
      {
        type: "operator",
        name: "current",
        children: 1,
      },
      {
        type: "operator",
        name: "allowed_op",
        children: 1,
        allowedParentTypes: { root: ["*"] },
      },
      {
        type: "operator",
        name: "forbidden_op",
        children: 1,
        allowedParentTypes: { other: ["*"] }, // Cannot be child of root
      },
      {
        type: "literal",
        name: "number",
        children: 0,
      },
      { type: "placeholder", name: "placeholder", children: 0 },
    ];

    // Get allowed replacement types
    const allowedTypes = getAllowedReplaceTypes(testTree, [0], constrainedSpecs);

    // Verify that allowed_op is in the list but forbidden_op is not
    expect(allowedTypes.map((s) => s.name)).toContain("allowed_op");
    expect(allowedTypes.map((s) => s.name)).not.toContain("forbidden_op");
    expect(allowedTypes.map((s) => s.name)).not.toContain("number"); // Different children count

    // Test that replacement with allowed type succeeds
    const allowedOpSpec = allowedTypes.find((s) => s.name === "allowed_op")!;
    expect(() => {
      replaceNode(testTree, [0], allowedOpSpec, constrainedSpecs);
    }).not.toThrow();

    const result = replaceNode(testTree, [0], allowedOpSpec, constrainedSpecs);
    expect(result.children[0].type).toBe("operator");
    expect(result.children[0].name).toBe("allowed_op");
  });

  it("should fail to replace with types not in getAllowedReplaceTypes", () => {
    const testTree: Tree = {
      type: "root",
      name: "root",
      children: [
        {
          type: "operator",
          name: "current",
          children: [
            { type: "placeholder", name: "placeholder", children: [], value: null },
          ],
          value: null,
        },
      ],
      value: null,
    };

    const constrainedSpecs: TreeSpec[] = [
      {
        type: "root",
        name: "root",
        children: 1,
        allowedChildTypes: { operator: ["allowed_op"] }, // Only allowed_op
      },
      {
        type: "operator",
        name: "current",
        children: 1,
      },
      {
        type: "operator",
        name: "allowed_op",
        children: 1,
      },
      {
        type: "operator",
        name: "forbidden_op",
        children: 1,
      },
      { type: "placeholder", name: "placeholder", children: 0 },
    ];

    // Get allowed replacement types
    const allowedTypes = getAllowedReplaceTypes(testTree, [0], constrainedSpecs);

    // Verify forbidden_op is not in the list
    expect(allowedTypes.map((s) => s.name)).not.toContain("forbidden_op");

    // Test that replacement with forbidden type fails
    const forbiddenOpSpec = constrainedSpecs.find((s) => s.name === "forbidden_op")!;
    expect(() => {
      replaceNode(testTree, [0], forbiddenOpSpec, constrainedSpecs);
    }).toThrow(/Type constraint violation/);
  });

  it("should detect circular references during insertNode operations", () => {
    // Create specs with circular reference but also compatible structure
    const circularSpecs: TreeSpec[] = [
      {
        type: "typeA",
        name: "nodeA",
        children: 1,
        allowedChildTypes: { typeB: ["*"], placeholder: ["*"] }, // Allow both typeB and placeholder
      },
      {
        type: "typeB",
        name: "nodeB",
        children: 1,
        allowedChildTypes: { typeA: ["*"], placeholder: ["*"] }, // Allow both typeA and placeholder
      },
      { type: "placeholder", name: "placeholder", children: 0 },
    ];

    // Validate specs first - should detect circular reference
    const validation = validateSpecDefinitions(circularSpecs);
    expect(validation.valid).toBe(false);
    if (!validation.valid) {
      expect(validation.errors[0].type).toBe("circular_reference");
    }

    // Despite circular reference in specs, insertNode should still work
    // if constraints are satisfied (circular reference is a spec design issue,
    // not a runtime operation issue)
    const tree: Tree = {
      type: "typeA",
      name: "nodeA",
      children: [
        { type: "placeholder", name: "placeholder", children: [], value: null },
      ],
      value: null,
    };

    const newType = circularSpecs.find((s) => s.name === "nodeB")!;

    // This should succeed because nodeB allows placeholder as child
    expect(() => {
      insertNode(tree, [0], newType, circularSpecs);
    }).not.toThrow();

    const result = insertNode(tree, [0], newType, circularSpecs);
    expect(result.children[0].type).toBe("typeB");
    expect(result.children[0].name).toBe("nodeB");
  });

  it("should handle constraint conflicts during replaceNode operations", () => {
    // Create specs where parent allows all "child" types, but specific child names have restrictions
    const conflictSpecs: TreeSpec[] = [
      {
        type: "parent",
        name: "parent",
        children: 1,
        allowedChildTypes: { child: ["good_child", "bad_child"] }, // Parent allows both children
      },
      {
        type: "child",
        name: "good_child",
        children: 1,
        allowedParentTypes: { parent: ["*"] }, // Child allows parent - OK
      },
      {
        type: "child",
        name: "bad_child",
        children: 1,
        allowedParentTypes: { other_parent: ["*"] }, // Child requires other_parent - CONFLICT
      },
      {
        type: "other_parent",
        name: "other_parent",
        children: 1,
        allowedChildTypes: { child: ["bad_child"] }, // other_parent allows bad_child
      },
      {
        type: "current",
        name: "current",
        children: 1,
      },
      { type: "placeholder", name: "placeholder", children: 0 },
    ];

    // Validate specs - should detect constraint conflict
    const validation = validateSpecDefinitions(conflictSpecs);
    expect(validation.valid).toBe(false);
    if (!validation.valid) {
      expect(validation.errors[0].type).toBe("constraint_conflict");
    }

    const tree: Tree = {
      type: "parent",
      name: "parent",
      children: [
        {
          type: "current",
          name: "current",
          children: [
            { type: "placeholder", name: "placeholder", children: [], value: null },
          ],
          value: null,
        },
      ],
      value: null,
    };

    // Try to replace with good_child - should succeed
    const goodChildSpec = conflictSpecs.find((s) => s.name === "good_child")!;
    expect(() => {
      replaceNode(tree, [0], goodChildSpec, conflictSpecs);
    }).not.toThrow();

    // Try to replace with bad_child - should fail due to constraint conflict
    const badChildSpec = conflictSpecs.find((s) => s.name === "bad_child")!;
    expect(() => {
      replaceNode(tree, [0], badChildSpec, conflictSpecs);
    }).toThrow(/Type constraint violation/);
  });

  it("should successfully insert when all constraints are satisfied", () => {
    const testTree: Tree = {
      type: "root",
      name: "root",
      children: [
        {
          type: "operator",
          name: "op1",
          children: [
            { type: "placeholder", name: "placeholder", children: [], value: null },
          ],
          value: null,
        },
      ],
      value: null,
    };

    const constrainedSpecs: TreeSpec[] = [
      {
        type: "root",
        name: "root",
        children: 1,
        allowedChildTypes: { operator: ["*"] },
      },
      {
        type: "operator",
        name: "op1",
        children: 1,
        allowedChildTypes: { literal: ["*"], operator: ["op2"] },
        allowedParentTypes: { root: ["*"] },
      },
      {
        type: "operator",
        name: "op2",
        children: 1,
        allowedParentTypes: { operator: ["*"] },
      },
      {
        type: "literal",
        name: "number",
        children: 0,
      },
      { type: "placeholder", name: "placeholder", children: 0 },
    ];

    // Insert op2 into op1's child - should succeed
    const op2Spec = constrainedSpecs.find((s) => s.name === "op2")!;
    expect(() => {
      insertNode(testTree, [0, 0], op2Spec, constrainedSpecs);
    }).not.toThrow();

    const result = insertNode(testTree, [0, 0], op2Spec, constrainedSpecs);
    expect(result.children[0].children[0].type).toBe("operator");
    expect(result.children[0].children[0].name).toBe("op2");
  });

  it("should fail to insert when constraints are violated", () => {
    const testTree: Tree = {
      type: "root",
      name: "root",
      children: [
        {
          type: "operator",
          name: "op1",
          children: [
            { type: "placeholder", name: "placeholder", children: [], value: null },
          ],
          value: null,
        },
      ],
      value: null,
    };

    const constrainedSpecs: TreeSpec[] = [
      {
        type: "root",
        name: "root",
        children: 1,
        allowedChildTypes: { operator: ["*"] },
      },
      {
        type: "operator",
        name: "op1",
        children: 1,
        allowedChildTypes: { literal: ["*"] }, // Only allows literal
        allowedParentTypes: { root: ["*"] },
      },
      {
        type: "operator",
        name: "op2",
        children: 1,
        allowedParentTypes: { operator: ["*"] },
      },
      {
        type: "literal",
        name: "number",
        children: 0,
      },
      { type: "placeholder", name: "placeholder", children: 0 },
    ];

    // Try to insert op2 into op1's child - should fail (op1 only allows literal)
    const op2Spec = constrainedSpecs.find((s) => s.name === "op2")!;
    expect(() => {
      insertNode(testTree, [0, 0], op2Spec, constrainedSpecs);
    }).toThrow(/Type constraint violation/);
  });
});

describe("Performance Tests", () => {
  describe("getAllowedChildTypes and getAllowedReplaceTypes Performance", () => {
    it("should execute getAllowedChildTypes in < 10ms for 100 TreeSpec elements", () => {
      // Generate large TreeSpec array (100 elements)
      const largeSpecs: TreeSpec[] = [];
      for (let i = 0; i < 100; i++) {
        largeSpecs.push({
          type: `type_${i % 10}`,
          name: `node_${i}`,
          children: i % 3,
          allowedChildTypes: i % 2 === 0 ? { [`type_${(i + 1) % 10}`]: ["*"] } : undefined,
          allowedParentTypes: i % 3 === 0 ? { [`type_${(i - 1 + 10) % 10}`]: ["*"] } : undefined,
        });
      }

      // Create a tree with nested structure
      const testTree: Tree = {
        type: "type_0",
        name: "node_0",
        children: [
          {
            type: "type_1",
            name: "node_1",
            children: [
              { type: "placeholder", name: "placeholder", children: [], value: null },
            ],
            value: null,
          },
        ],
        value: null,
      };

      // Measure execution time
      const startTime = performance.now();
      const result = getAllowedChildTypes(testTree, [0], largeSpecs);
      const endTime = performance.now();
      const executionTime = endTime - startTime;

      // Verify result is valid
      expect(Array.isArray(result)).toBe(true);
      
      // Performance assertion: should be < 10ms
      expect(executionTime).toBeLessThan(10);
      console.log(`getAllowedChildTypes execution time: ${executionTime.toFixed(2)}ms`);
    });

    it("should execute getAllowedReplaceTypes in < 10ms for 100 TreeSpec elements", () => {
      // Generate large TreeSpec array (100 elements)
      const largeSpecs: TreeSpec[] = [];
      for (let i = 0; i < 100; i++) {
        largeSpecs.push({
          type: `type_${i % 10}`,
          name: `node_${i}`,
          children: i % 3,
          allowedChildTypes: i % 2 === 0 ? { [`type_${(i + 1) % 10}`]: ["*"] } : undefined,
          allowedParentTypes: i % 3 === 0 ? { [`type_${(i - 1 + 10) % 10}`]: ["*"] } : undefined,
        });
      }

      // Create a tree with nested structure
      const testTree: Tree = {
        type: "type_0",
        name: "node_0",
        children: [
          {
            type: "type_1",
            name: "node_1",
            children: [
              { type: "placeholder", name: "placeholder", children: [], value: null },
            ],
            value: null,
          },
        ],
        value: null,
      };

      // Measure execution time
      const startTime = performance.now();
      const result = getAllowedReplaceTypes(testTree, [0], largeSpecs);
      const endTime = performance.now();
      const executionTime = endTime - startTime;

      // Verify result is valid
      expect(Array.isArray(result)).toBe(true);
      
      // Performance assertion: should be < 10ms
      expect(executionTime).toBeLessThan(10);
      console.log(`getAllowedReplaceTypes execution time: ${executionTime.toFixed(2)}ms`);
    });
  });

  describe("validateSpecDefinitions Performance", () => {
    it("should execute circular reference detection in < 100ms for 100 TreeSpec elements", () => {
      // Generate large TreeSpec array with complex constraint graph (100 elements)
      const largeSpecs: TreeSpec[] = [];
      for (let i = 0; i < 100; i++) {
        largeSpecs.push({
          type: `type_${i}`,
          name: `node_${i}`,
          children: i % 3,
          allowedChildTypes: {
            [`type_${(i + 1) % 100}`]: ["*"],
            [`type_${(i + 2) % 100}`]: ["*"],
          },
          allowedParentTypes: {
            [`type_${(i - 1 + 100) % 100}`]: ["*"],
          },
        });
      }

      // Measure execution time
      const startTime = performance.now();
      const result = validateSpecDefinitions(largeSpecs);
      const endTime = performance.now();
      const executionTime = endTime - startTime;

      // Verify result structure (should detect circular reference)
      expect(result).toBeDefined();
      expect(typeof result.valid).toBe("boolean");
      
      // Performance assertion: should be < 100ms
      expect(executionTime).toBeLessThan(100);
      console.log(`validateSpecDefinitions execution time: ${executionTime.toFixed(2)}ms`);
    });
  });

  describe("insertNode Performance", () => {
    it("should execute insertNode in < 50ms for deeply nested structure (10 levels)", () => {
      // Generate TreeSpec for deep nesting
      const deepSpecs: TreeSpec[] = [
        { type: "root", name: "root", children: 1 },
        { type: "operator", name: "op", children: 1 },
        { type: "literal", name: "leaf", children: 0 },
        { type: "placeholder", name: "placeholder", children: 0 },
      ];

      // Create deeply nested tree (10 levels)
      function createDeepTree(depth: number): Tree {
        if (depth === 0) {
          return { type: "placeholder", name: "placeholder", children: [], value: null };
        }
        return {
          type: depth === 10 ? "root" : "operator",
          name: depth === 10 ? "root" : "op",
          children: [createDeepTree(depth - 1)],
          value: null,
        };
      }

      const deepTree = createDeepTree(10);
      const newType = deepSpecs.find((s) => s.name === "op")!;

      // Measure execution time for insertion at deep position
      const startTime = performance.now();
      const result = insertNode(deepTree, [0, 0, 0, 0, 0, 0, 0, 0, 0], newType, deepSpecs);
      const endTime = performance.now();
      const executionTime = endTime - startTime;

      // Verify result is valid
      expect(result).toBeDefined();
      expect(result.type).toBe("root");
      
      // Performance assertion: should be < 50ms
      expect(executionTime).toBeLessThan(50);
      console.log(`insertNode (10 levels deep) execution time: ${executionTime.toFixed(2)}ms`);
    });
  });

  describe("transformTreeToArray Performance", () => {
    it("should execute transformTreeToArray in < 200ms for large tree (1000 nodes)", () => {
      // Generate specs for large tree
      const largeTreeSpecs: TreeSpec[] = [
        { type: "root", name: "root", children: 10 },
        { type: "operator", name: "op", children: 10 },
        { type: "literal", name: "leaf", children: 0, value: z.number() },
      ];

      // Create large tree recursively (approximately 1000 nodes)
      let nodeCount = 0;
      function createLargeTree(maxDepth: number, currentDepth: number): Tree {
        nodeCount++;
        if (currentDepth >= maxDepth || nodeCount > 1000) {
          return { type: "literal", name: "leaf", children: [], value: 42 };
        }
        
        const childCount = currentDepth === 0 ? 10 : 10;
        return {
          type: currentDepth === 0 ? "root" : "operator",
          name: currentDepth === 0 ? "root" : "op",
          children: Array.from({ length: childCount }, () =>
            createLargeTree(maxDepth, currentDepth + 1)
          ),
          value: null,
        };
      }

      const largeTree = createLargeTree(3, 0); // Creates ~1111 nodes (1 + 10 + 100 + 1000)
      console.log(`Created tree with ${nodeCount} nodes`);

      // Measure execution time
      const startTime = performance.now();
      const result = transformTreeToArray(largeTree, largeTreeSpecs);
      const endTime = performance.now();
      const executionTime = endTime - startTime;

      // Verify result is valid
      expect(Array.isArray(result)).toBe(true);
      expect(result.length).toBeGreaterThan(0);
      
      // Performance assertion: should be < 200ms
      expect(executionTime).toBeLessThan(200);
      console.log(`transformTreeToArray (${nodeCount} nodes) execution time: ${executionTime.toFixed(2)}ms`);
    });
  });
});
