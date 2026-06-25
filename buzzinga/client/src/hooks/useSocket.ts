import { useEffect, useRef, useState, useCallback } from 'react';
import { io, Socket } from 'socket.io-client';
import { GameState, BuzzEntry, Player, Team } from '../types';

export function useSocket(sessionId?: string) {
  const socketRef = useRef<Socket | null>(null);
  const [connected, setConnected] = useState(false);
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [players, setPlayers] = useState<Player[]>([]);
  const [teams, setTeams] = useState<Team[]>([]);

  useEffect(() => {
    const socket = io(window.location.origin, {
      transports: ['websocket', 'polling'],
    });
    socketRef.current = socket;

    socket.on('connect', () => setConnected(true));
    socket.on('disconnect', () => setConnected(false));

    if (sessionId) {
      socket.emit('session:join', sessionId);
    }

    socket.on('game:state', (state: GameState) => setGameState(state));
    socket.on('scores:update', ({ players: p, teams: t }: { players: Player[]; teams: Team[] }) => {
      setPlayers(p);
      setTeams(t);
    });
    socket.on('player:joined', (player: Player) => {
      setPlayers(prev => [...prev.filter(p => p.id !== player.id), player]);
    });
    socket.on('team:created', (team: Team) => {
      setTeams(prev => [...prev.filter(t => t.id !== team.id), team]);
    });

    return () => { socket.disconnect(); };
  }, [sessionId]);

  const emit = useCallback((event: string, data?: any) => {
    socketRef.current?.emit(event, data);
  }, []);

  const on = useCallback((event: string, handler: (...args: any[]) => void) => {
    socketRef.current?.on(event, handler);
    return () => { socketRef.current?.off(event, handler); };
  }, []);

  return { socket: socketRef.current, connected, gameState, players, teams, emit, on, setPlayers, setTeams };
}
