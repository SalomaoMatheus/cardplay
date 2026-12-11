import { useEffect, useRef, useState } from 'react';

// Largura atual de um elemento, para os gráficos SVG/canvas acompanharem o layout
export function useLargura () {
  const ref = useRef(null);
  const [largura, setLargura] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const obs = new ResizeObserver(([e]) => setLargura(Math.floor(e.contentRect.width)));
    obs.observe(el);
    return () => obs.disconnect();
  }, []);
  return [ref, largura];
}
