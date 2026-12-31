-- The database tables. Safe to run again: it never deletes or changes existing tables.
-- Run it with: npm run db:setup

-- One insurance request from a broker.
CREATE TABLE IF NOT EXISTS requests (
  id          integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  company     text, -- empty until the reader finds it
  broker      text NOT NULL,
  subject     text NOT NULL,
  status      text NOT NULL DEFAULT 'new' CHECK (status IN (
                'new', 'reading', 'waiting for broker', 'ready for decision',
                'with senior', 'decided', 'failed')),
  received_at timestamptz NOT NULL DEFAULT now()
);

-- The files attached to a request.
CREATE TABLE IF NOT EXISTS papers (
  id           integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  request_id   integer NOT NULL REFERENCES requests (id),
  file_name    text NOT NULL,
  file_type    text NOT NULL, -- for example application/pdf
  file_content bytea NOT NULL,
  UNIQUE (request_id, file_name)
);

-- Emails to and from the broker.
CREATE TABLE IF NOT EXISTS messages (
  id         integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  request_id integer NOT NULL REFERENCES requests (id),
  direction  text NOT NULL CHECK (direction IN ('from broker', 'to broker')),
  subject    text NOT NULL,
  body       text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- One row each time the agents run on a request.
CREATE TABLE IF NOT EXISTS agent_runs (
  id         integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  request_id integer NOT NULL REFERENCES requests (id),
  records    jsonb NOT NULL, -- the full output of each agent, from lib/agents/run.ts
  model      text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (id, request_id) -- lets decisions check that the run is for the same request
);

-- What a person chose. A referred request can have two: one from the first
-- person and one from the senior. The checks with \S mean "not blank".
CREATE TABLE IF NOT EXISTS decisions (
  id            integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  request_id    integer NOT NULL REFERENCES requests (id),
  agent_run_id  integer NOT NULL,
  ai_suggestion text NOT NULL CHECK (ai_suggestion IN ('quote', 'decline', 'refer')),
  human_choice  text NOT NULL CHECK (human_choice IN ('quote', 'decline', 'refer')),
  reason        text NOT NULL CHECK (reason ~ '\S'),
  person_name   text NOT NULL CHECK (person_name ~ '\S'),
  person_role   text NOT NULL CHECK (person_role ~ '\S'),
  created_at    timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (agent_run_id, request_id) REFERENCES agent_runs (id, request_id)
);

-- The stand-in policy system: copies of checked details. It is not a real system.
CREATE TABLE IF NOT EXISTS policy_records (
  id           integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  request_id   integer NOT NULL REFERENCES requests (id),
  agent_run_id integer NOT NULL UNIQUE, -- the same details can only be sent once
  details      jsonb NOT NULL, -- PolicyDetails, from lib/policy-system.ts
  sent_by      text NOT NULL CHECK (sent_by ~ '\S'),
  sent_at      timestamptz NOT NULL DEFAULT now(),
  FOREIGN KEY (agent_run_id, request_id) REFERENCES agent_runs (id, request_id)
);

-- Everything that happened to a request. Rows can only be added.
CREATE TABLE IF NOT EXISTS history (
  id         integer GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  request_id integer NOT NULL REFERENCES requests (id),
  actor_type text NOT NULL CHECK (actor_type IN ('person', 'agent')),
  actor_name text NOT NULL CHECK (actor_name ~ '\S'),
  action     text NOT NULL,
  details    jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE OR REPLACE FUNCTION block_history_changes() RETURNS trigger AS $$
BEGIN
  RAISE EXCEPTION 'History can only be added to. % is not allowed.', TG_OP;
END;
$$ LANGUAGE plpgsql;

-- TRUNCATE is blocked too, because it would delete every row at once.
CREATE OR REPLACE TRIGGER history_add_only
  BEFORE UPDATE OR DELETE OR TRUNCATE ON history
  FOR EACH STATEMENT EXECUTE FUNCTION block_history_changes();
