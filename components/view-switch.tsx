'use client';

import { LayoutGrid, List } from 'lucide-react';
import { useEffect, useState } from 'react';

export function ViewSwitch() {
  const [grid, setGrid] = useState(false);
  useEffect(() => {
    try {
      setGrid(localStorage.getItem('post-view') === 'grid');
    } catch {}
  }, []);

  function choose(value: boolean) {
    setGrid(value);
    try {
      localStorage.setItem('post-view', value ? 'grid' : 'list');
    } catch {}
  }

  return (
    <div role="group" className={grid ? "view-switch is-grid" : "view-switch"} aria-label="文章显示方式">
      <button type="button" onClick={() => choose(false)} aria-label="列表视图" title="列表视图" aria-pressed={!grid}><List size={20} /></button>
      <button type="button" onClick={() => choose(true)} aria-label="网格视图" title="网格视图" aria-pressed={grid}><LayoutGrid size={17} /></button>
    </div>
  );
}
