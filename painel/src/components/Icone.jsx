// Ícones de traço (desenho no estilo Lucide), sempre decorativos: o texto ao lado carrega o sentido

const PATHS = {
  atualizar: 'M21 12a9 9 0 1 1-2.64-6.36M21 4v5h-5',
  subiu: 'M7 17 17 7M8 7h9v9',
  desceu: 'M7 7l10 10M17 8v9H8',
  celular: 'M8 2h8a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zM12 18h.01',
  tablet: 'M6 2h12a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zM12 18h.01',
  notebook: 'M5 4h14a1 1 0 0 1 1 1v10H4V5a1 1 0 0 1 1-1zM2 19h20',
  monitor: 'M3 3h18a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM8 21h8M12 17v4',
  tabela: 'M3 3h18v18H3zM3 9h18M3 15h18M9 3v18',
  grafico: 'M3 3v18h18M7 15l4-4 3 3 5-6',
  alerta: 'M12 9v4M12 17h.01M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z',
  estrela: 'M12 2l2.2 7.8L22 12l-7.8 2.2L12 22l-2.2-7.8L2 12l7.8-2.2z',
};

export default function Icone ({ nome, tamanho = 16, ...props }) {
  return (
    <svg width={tamanho} height={tamanho} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false" {...props}>
      <path d={PATHS[nome]} />
    </svg>
  );
}
