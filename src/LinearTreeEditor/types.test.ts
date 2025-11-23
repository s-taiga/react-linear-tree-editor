import { describe, it, expect } from 'vitest';
import type { MenuCoordinates, ViewportInfo } from './InteractiveTreeEditor';
import type { TreePos } from './util';
import type { MenuMode } from './EditMenu';

// タスク1.1: MenuStateインターフェース（テスト用に定義）
interface MenuState {
  isOpen: boolean;
  position: TreePos | null;
  mode: MenuMode | null;
  coordinates: MenuCoordinates | null;
}

// タスク1.1: MenuCoordinatesインターフェースのテスト
describe('MenuCoordinates Type', () => {
  it('should accept valid MenuCoordinates with below placement', () => {
    const coords: MenuCoordinates = {
      top: 100,
      left: 50,
      placement: 'below',
    };
    
    expect(coords.top).toBe(100);
    expect(coords.left).toBe(50);
    expect(coords.placement).toBe('below');
  });

  it('should accept valid MenuCoordinates with above placement', () => {
    const coords: MenuCoordinates = {
      top: 200,
      left: 75,
      placement: 'above',
    };
    
    expect(coords.top).toBe(200);
    expect(coords.left).toBe(75);
    expect(coords.placement).toBe('above');
  });

  it('should accept negative coordinates', () => {
    const coords: MenuCoordinates = {
      top: -10,
      left: -5,
      placement: 'below',
    };
    
    expect(coords.top).toBe(-10);
    expect(coords.left).toBe(-5);
  });
});

// タスク1.1: MenuStateインターフェースのテスト
describe('MenuState Type with coordinates', () => {
  it('should accept MenuState with null coordinates', () => {
    const state: MenuState = {
      isOpen: false,
      position: null,
      mode: null,
      coordinates: null,
    };
    
    expect(state.coordinates).toBeNull();
  });

  it('should accept MenuState with valid coordinates', () => {
    const state: MenuState = {
      isOpen: true,
      position: [0],
      mode: null,
      coordinates: {
        top: 150,
        left: 100,
        placement: 'below',
      },
    };
    
    expect(state.coordinates).toBeDefined();
    expect(state.coordinates?.top).toBe(150);
    expect(state.coordinates?.left).toBe(100);
    expect(state.coordinates?.placement).toBe('below');
  });
});

// タスク1.2: ViewportInfoインターフェースのテスト
describe('ViewportInfo Type', () => {
  it('should accept valid ViewportInfo', () => {
    const viewport: ViewportInfo = {
      width: 1024,
      height: 768,
      scrollX: 0,
      scrollY: 100,
    };
    
    expect(viewport.width).toBe(1024);
    expect(viewport.height).toBe(768);
    expect(viewport.scrollX).toBe(0);
    expect(viewport.scrollY).toBe(100);
  });

  it('should accept ViewportInfo with zero scroll', () => {
    const viewport: ViewportInfo = {
      width: 1920,
      height: 1080,
      scrollX: 0,
      scrollY: 0,
    };
    
    expect(viewport.scrollX).toBe(0);
    expect(viewport.scrollY).toBe(0);
  });

  it('should accept ViewportInfo with positive scroll values', () => {
    const viewport: ViewportInfo = {
      width: 800,
      height: 600,
      scrollX: 250,
      scrollY: 500,
    };
    
    expect(viewport.scrollX).toBe(250);
    expect(viewport.scrollY).toBe(500);
  });
});
