-- Eventos de uso do tarot (v2). Sem IP, cookie ou id persistente: "session" vale só para a aba (sessionStorage).
CREATE TABLE events (
  id INTEGER PRIMARY KEY,
  at INTEGER NOT NULL,          -- hora do evento, em segundos (epoch)
  session TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('acesso', 'tiragem', 'carta', 'clique')),
  spread TEXT,                  -- tiragem/carta: tipo de tiragem
  card INTEGER,                 -- carta: id da carta
  x REAL,                       -- clique: posição relativa ao canvas, 0 a 1
  y REAL,
  screen TEXT                   -- acesso/clique: faixa de largura de tela
);

CREATE INDEX events_type_at ON events (type, at);
