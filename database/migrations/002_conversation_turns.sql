-- 002_conversation_turns.sql
-- Standalone voice-agent tables for the mobile app.
-- These reference Supabase's built-in auth.users(uuid) and do NOT touch the
-- web app's existing conversation_sessions table (which uses integer IDs
-- against a custom users table).

create table if not exists voice_sessions (
    id uuid primary key default gen_random_uuid(),
    user_id uuid not null references auth.users(id) on delete cascade,
    jlpt_level text,
    character text,
    started_at timestamptz not null default now(),
    ended_at timestamptz
);

create index if not exists idx_voice_sessions_user
    on voice_sessions(user_id, started_at desc);

create table if not exists voice_turns (
    id uuid primary key default gen_random_uuid(),
    session_id uuid not null references voice_sessions(id) on delete cascade,
    turn_index int not null,
    user_transcript_jp text,
    user_transcript_reading text,
    agent_reply_jp text,
    agent_reply_reading text,
    agent_reply_tanglish text,
    agent_correction text,
    intent text,
    latency_ms int,
    created_at timestamptz not null default now()
);

create index if not exists idx_voice_turns_session
    on voice_turns(session_id, turn_index);

-- RLS on voice_sessions
alter table voice_sessions enable row level security;

drop policy if exists "Users can read own voice sessions" on voice_sessions;
create policy "Users can read own voice sessions" on voice_sessions
    for select using (user_id = auth.uid());

drop policy if exists "Users can insert own voice sessions" on voice_sessions;
create policy "Users can insert own voice sessions" on voice_sessions
    for insert with check (user_id = auth.uid());

drop policy if exists "Users can update own voice sessions" on voice_sessions;
create policy "Users can update own voice sessions" on voice_sessions
    for update using (user_id = auth.uid());

-- RLS on voice_turns (via session ownership)
alter table voice_turns enable row level security;

drop policy if exists "Users can read own voice turns" on voice_turns;
create policy "Users can read own voice turns" on voice_turns
    for select using (
        exists (
            select 1 from voice_sessions s
            where s.id = voice_turns.session_id
              and s.user_id = auth.uid()
        )
    );

drop policy if exists "Users can insert own voice turns" on voice_turns;
create policy "Users can insert own voice turns" on voice_turns
    for insert with check (
        exists (
            select 1 from voice_sessions s
            where s.id = voice_turns.session_id
              and s.user_id = auth.uid()
        )
    );
