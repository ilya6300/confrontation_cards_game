import React, { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  Cpu,
  Globe,
  Loader2,
  Lock,
  PlusCircle,
  Search,
  Shield,
  Skull,
  SlidersHorizontal,
  Swords,
  Users,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import type { BattleFormat, CardSide } from '../types/game';
import { GameButton } from './GameButton';
import { CornerRivets, RiftDivider } from './TacticalChrome';
import { ProfileFrameAvatar } from './ProfileFrameAvatar';
import {
  getUnlockedCardIdsForSide,
  isFactionDeckPlayable,
  useEconomy,
} from '../utils/economy';
import {
  onlineClient,
  type OnlineQueueStatus,
  type OnlineRoomView,
} from '../utils/onlineClient';
import { sound } from '../utils/sound';

interface OnlineLobbyModalProps {
  isOpen: boolean;
  room: OnlineRoomView | null;
  initialFormat: BattleFormat;
  initialSide: CardSide;
  onOpenDeckBuilder: (side: CardSide) => void;
  onClose: () => void;
}

const FACTIONS: {
  id: CardSide;
  label: string;
  sub: string;
  icon: typeof Shield;
  accent: string;
  activeCls: string;
}[] = [
  {
    id: 'resistance',
    label: 'Сопротивление',
    sub: 'Люди и техника',
    icon: Shield,
    accent: 'text-[#7fd0ea]',
    activeCls: 'bg-[#162d38] border-[#78cde8] text-[#eaf7fb]',
  },
  {
    id: 'dark_side',
    label: 'Тёмная сторона',
    sub: 'Нежить и магия',
    icon: Skull,
    accent: 'text-[#ea6b54]',
    activeCls: 'bg-[#311519] border-[#e27162] text-[#faeae6]',
  },
  {
    id: 'cyber_aliens',
    label: 'Киберпришельцы',
    sub: 'Дроны и плазма',
    icon: Cpu,
    accent: 'text-[#5ce6b0]',
    activeCls: 'bg-[#0e2a21] border-[#5ce6b0] text-[#ecfdf5]',
  },
];

function formatQueueTimer(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const OnlineLobbyModal: React.FC<OnlineLobbyModalProps> = ({
  isOpen,
  room,
  initialFormat,
  initialSide,
  onOpenDeckBuilder,
  onClose,
}) => {
  const economy = useEconomy();
  const [selectedFormat, setSelectedFormat] =
    useState<BattleFormat>(initialFormat);
  const [selectedSide, setSelectedSide] = useState<CardSide>(initialSide);
  const [joinCode, setJoinCode] = useState('');
  const [copiedCode, setCopiedCode] = useState(false);
  const [errorText, setErrorText] = useState<string | null>(null);
  const [wsConnected, setWsConnected] = useState<boolean>(() =>
    onlineClient.isConnected()
  );
  const [queueStatus, setQueueStatus] = useState<OnlineQueueStatus>(() =>
    onlineClient.getQueueStatus()
  );
  const [searchSeconds, setSearchSeconds] = useState<number>(0);

  useEffect(() => {
    if (!isOpen) return;
    setSelectedFormat(initialFormat);
    setSelectedSide(initialSide);
    setErrorText(null);
    onlineClient.connect();
    setWsConnected(onlineClient.isConnected());
    setQueueStatus(onlineClient.getQueueStatus());

    const offConn = onlineClient.onConnectionChange((c) => setWsConnected(c));
    const offErr = onlineClient.onError((msg) => setErrorText(msg));
    const offClosed = onlineClient.onRoomClosed((msg) => setErrorText(msg));
    const offQueue = onlineClient.onQueueStatus((status) => setQueueStatus(status));
    return () => {
      offConn();
      offErr();
      offClosed();
      offQueue();
    };
  }, [isOpen, initialFormat, initialSide]);

  useEffect(() => {
    if (!queueStatus.searching) {
      setSearchSeconds(0);
      return;
    }
    const started = queueStatus.startedAt ?? Date.now();
    const update = () => {
      setSearchSeconds(Math.max(0, Math.floor((Date.now() - started) / 1000)));
    };
    update();
    const id = window.setInterval(update, 1000);
    return () => window.clearInterval(id);
  }, [queueStatus.searching, queueStatus.startedAt]);

  if (!isOpen) return null;

  const currentSideForBuilder = room
    ? (room.myRole === 'player1'
        ? room.players.player1?.side
        : room.players.player2?.side) ?? selectedSide
    : selectedSide;

  const handleCopyCode = async () => {
    if (!room) return;
    sound.playUiClick();
    try {
      await navigator.clipboard.writeText(room.roomCode);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      // ignore
    }
  };

  const isHost = room?.myRole === 'player1';
  const mePlayer = room
    ? room.myRole === 'player1'
      ? room.players.player1
      : room.players.player2
    : null;
  const oppPlayer = room
    ? room.myRole === 'player1'
      ? room.players.player2
      : room.players.player1
    : null;

  const canPlayMyFaction = isFactionDeckPlayable(
    economy,
    mePlayer?.side ?? selectedSide
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Сетевая игра 1 на 1"
      className="fixed inset-0 z-[70] bg-[#04070c]/92 backdrop-blur-md flex items-center justify-center p-0 sm:p-4 overflow-hidden"
    >
      <div className="relative w-full h-dvh sm:h-auto sm:max-h-[92dvh] sm:max-w-2xl steel-plate sm:rounded-[6px] border-0 sm:border border-[#3d566d] flex flex-col overflow-hidden">
        <CornerRivets tone="rift" />

        {/* Header */}
        <header className="shrink-0 px-3 sm:px-5 py-2.5 bg-gradient-to-b from-[#1f2d3b] via-[#151f29] to-[#0f161e] border-b border-[#34485c] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Globe className="w-4 h-4 sm:w-5 sm:h-5 text-[#7fd0ea] shrink-0" />
            <h2 className="font-display text-sm sm:text-lg font-bold text-[#eef5fb] tracking-[0.06em] uppercase truncate">
              {room ? `Комната ${room.roomCode}` : 'Сетевой бой 1×1'}
            </h2>
            <span
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-[3px] border font-led text-[10px] shrink-0 ${
                wsConnected
                  ? 'bg-[#0e281f] border-[#34d399]/60 text-[#6ee7b7]'
                  : 'bg-[#2a1417] border-[#d25a50]/60 text-[#fca5a5]'
              }`}
            >
              {wsConnected ? (
                <Wifi className="w-3 h-3" />
              ) : (
                <WifiOff className="w-3 h-3" />
              )}
              <span>{wsConnected ? 'ON' : '...'}</span>
            </span>
          </div>

          <button
            type="button"
            onClick={() => {
              sound.playUiClick();
              if (queueStatus.searching) {
                onlineClient.leaveQueue();
              }
              if (room) {
                onlineClient.leaveRoom();
              }
              onClose();
            }}
            aria-label="Закрыть"
            className="w-9 h-9 rounded-[4px] bg-[#141e29] hover:bg-[#1e2d3d] border border-[#34495e] hover:border-[#78cce8] flex items-center justify-center text-[#d2e2f0] hover:text-white transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </header>

        {/* Body */}
        <div className="flex-1 min-h-0 overflow-y-auto steel-scrollbar p-3 sm:p-5 space-y-4">
          {errorText && (
            <div className="p-2.5 rounded-[4px] bg-[#2a1115] border border-[#b94444]/80 text-xs text-[#ffd2cd] flex items-center justify-between gap-2">
              <span>{errorText}</span>
              <button
                type="button"
                onClick={() => setErrorText(null)}
                className="text-[#fca5a5] hover:text-white cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {!room ? (
            <div className="space-y-4">
              {/* Format choice */}
              <div className="space-y-1.5">
                <div className="font-display text-xs uppercase tracking-[0.08em] text-[#9cb2c7]">
                  Режим боя (всегда 1 на 1)
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={queueStatus.searching}
                    onClick={() => {
                      sound.playUiClick();
                      setSelectedFormat('custom_15');
                    }}
                    className={`p-3 rounded-[5px] border text-left transition-colors ${
                      queueStatus.searching ? 'opacity-65 cursor-not-allowed ' : 'cursor-pointer '
                    }${
                      selectedFormat === 'custom_15'
                        ? 'bg-[#162d38] border-[#78cde8] text-[#eef8fc]'
                        : 'bg-[#0d141d] border-[#293847] text-[#9eb2c4] hover:border-[#4b657d]'
                    }`}
                  >
                    <div className="font-display text-sm font-bold uppercase tracking-[0.05em]">
                      Битва (15×15)
                    </div>
                    <div className="text-[11px] text-[#9cb2c7] mt-0.5">
                      Ваша собранная колода из 15 карт
                    </div>
                  </button>

                  <button
                    type="button"
                    disabled={queueStatus.searching}
                    onClick={() => {
                      sound.playUiClick();
                      setSelectedFormat('all_cards');
                    }}
                    className={`p-3 rounded-[5px] border text-left transition-colors ${
                      queueStatus.searching ? 'opacity-65 cursor-not-allowed ' : 'cursor-pointer '
                    }${
                      selectedFormat === 'all_cards'
                        ? 'bg-[#311519] border-[#e27162] text-[#faeae6]'
                        : 'bg-[#0d141d] border-[#293847] text-[#9eb2c4] hover:border-[#4b657d]'
                    }`}
                  >
                    <div className="font-display text-sm font-bold uppercase tracking-[0.05em]">
                      Куча-мала (1×1)
                    </div>
                    <div className="text-[11px] text-[#cbb6b2] mt-0.5">
                      Все открытые карты фракции в руке
                    </div>
                  </button>
                </div>
              </div>

              {/* Faction selection */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-xs uppercase tracking-[0.08em] text-[#9cb2c7]">
                    Ваша фракция
                  </span>
                  {selectedFormat === 'custom_15' && !queueStatus.searching && (
                    <button
                      type="button"
                      onClick={() => {
                        sound.playUiClick();
                        onOpenDeckBuilder(selectedSide);
                      }}
                      className="inline-flex items-center gap-1 text-xs text-[#7fd0ea] hover:text-[#b2e8fa] cursor-pointer"
                    >
                      <SlidersHorizontal className="w-3.5 h-3.5" />
                      <span>Настроить колоду</span>
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {FACTIONS.map((f) => {
                    const unlocked = getUnlockedCardIdsForSide(economy, f.id).length;
                    const playable = isFactionDeckPlayable(economy, f.id);
                    const active = selectedSide === f.id;
                    const Icon = f.icon;
                    return (
                      <button
                        key={f.id}
                        type="button"
                        disabled={!playable || queueStatus.searching}
                        onClick={() => {
                          if (!playable || queueStatus.searching) return;
                          sound.playUiClick();
                          setSelectedSide(f.id);
                        }}
                        className={`p-2.5 rounded-[5px] border text-left transition-colors ${
                          !playable || queueStatus.searching
                            ? 'opacity-55 cursor-not-allowed bg-[#0a0f15] border-[#1f2c38]'
                            : active
                            ? `cursor-pointer ${f.activeCls}`
                            : 'cursor-pointer bg-[#0e151d] border-[#293847] text-[#9eb2c4] hover:border-[#4b657d]'
                        }`}
                      >
                        <div className="flex items-center gap-1.5 font-display text-xs font-bold uppercase">
                          {playable ? (
                            <Icon className={`w-4 h-4 ${active ? f.accent : 'text-[#6c7f91]'}`} />
                          ) : (
                            <Lock className="w-4 h-4 text-[#f0ba73]" />
                          )}
                          <span className="truncate">{f.label}</span>
                        </div>
                        <div className="text-[10px] text-[#8fa5b8] mt-0.5">
                          {playable ? f.sub : `Открыто ${unlocked}/15`}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Primary Automatic 1v1 Matchmaking */}
              <div className="p-3.5 sm:p-4 rounded-[5px] steel-recessed border-[#2c5d4e] bg-[#0a1a16]/90 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Search className="w-4 h-4 text-[#5ce6b0]" />
                    <span className="font-display text-sm font-bold uppercase tracking-[0.06em] text-[#ecfdf5]">
                      Быстрый подбор соперника 1×1
                    </span>
                  </div>
                  <span className="font-led text-[10px] px-2 py-0.5 rounded-[3px] bg-[#0e2d24] border border-[#34d399]/50 text-[#86efac]">
                    {selectedFormat === 'custom_15' ? 'БИТВА 15×15' : 'КУЧА-МАЛА 1×1'}
                  </span>
                </div>

                {queueStatus.searching ? (
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                    <div className="flex items-center gap-3 min-w-0">
                      <Loader2 className="w-5 h-5 text-[#5ce6b0] animate-spin shrink-0" />
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-[#ecfdf5]">
                          Поиск соперника... <span className="font-led text-[#7df5c7]">{formatQueueTimer(searchSeconds)}</span>
                        </div>
                        <div className="text-xs text-[#9ec9b8]">
                          Бой начнётся автоматически, как только второй игрок нажмёт «Найти бой».
                        </div>
                      </div>
                    </div>
                    <GameButton
                      type="button"
                      variant="crimson"
                      size="sm"
                      onClick={() => {
                        sound.playUiClick();
                        onlineClient.leaveQueue();
                      }}
                      className="shrink-0"
                    >
                      Отменить поиск
                    </GameButton>
                  </div>
                ) : (
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <p className="text-xs text-[#a5ccc0]">
                      Нажмите «Найти бой» — сервер подберёт второго игрока в выбранном режиме и сразу запустит дуэль.
                    </p>
                    <GameButton
                      type="button"
                      variant="emerald"
                      size="md"
                      withOrnaments
                      disabled={!canPlayMyFaction}
                      onClick={() => {
                        sound.playSelect();
                        setErrorText(null);
                        onlineClient.joinQueue(selectedFormat, selectedSide);
                      }}
                      className="shrink-0 sm:min-w-[190px]"
                    >
                      <Swords className="w-4 h-4" />
                      <span>Найти бой</span>
                    </GameButton>
                  </div>
                )}
              </div>

              <RiftDivider className="w-full" />

              {/* Secondary: Create vs Join Friend by 5-char Room Code */}
              <div className="space-y-2">
                <div className="font-display text-xs uppercase tracking-[0.08em] text-[#9cb2c7]">
                  С другом по 5-значному коду
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="p-3 rounded-[5px] steel-recessed border-[#2d4559] flex flex-col justify-between gap-2.5">
                    <div>
                      <div className="font-display text-sm font-bold uppercase text-[#eef5fb]">
                        Создать комнату
                      </div>
                      <p className="text-xs text-[#95adc2] mt-1">
                        Получите 5-значный код, чтобы пригласить друга.
                      </p>
                    </div>
                    <GameButton
                      variant="primary"
                      size="sm"
                      fullWidth
                      disabled={!canPlayMyFaction || queueStatus.searching}
                      onClick={() => {
                        sound.playSelect();
                        setErrorText(null);
                        onlineClient.createRoom(selectedFormat, selectedSide);
                      }}
                    >
                      <PlusCircle className="w-4 h-4" />
                      <span>Создать комнату</span>
                    </GameButton>
                  </div>

                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!joinCode.trim() || !canPlayMyFaction || queueStatus.searching) return;
                      sound.playSelect();
                      setErrorText(null);
                      onlineClient.joinRoom(joinCode, selectedSide);
                    }}
                    className="p-3 rounded-[5px] steel-recessed border-[#2d4559] flex flex-col justify-between gap-2.5"
                  >
                    <div>
                      <div className="font-display text-sm font-bold uppercase text-[#eef5fb]">
                        Войти по коду
                      </div>
                      <input
                        type="text"
                        value={joinCode}
                        onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                        maxLength={8}
                        disabled={queueStatus.searching}
                        placeholder="Напр.: A7K2Q"
                        className="mt-1.5 w-full h-9 px-3 rounded-[4px] bg-[#070b10] border border-[#35485b] focus:border-[#79cce8] focus:outline-none font-led text-sm tracking-[0.18em] text-center uppercase text-[#f2f7fc] placeholder-[#52677b]"
                      />
                    </div>
                    <GameButton
                      type="submit"
                      variant="secondary"
                      size="sm"
                      fullWidth
                      disabled={joinCode.trim().length < 4 || !canPlayMyFaction || queueStatus.searching}
                    >
                      <Users className="w-4 h-4" />
                      <span>Подключиться</span>
                    </GameButton>
                  </form>
                </div>
              </div>
            </div>
          ) : (
            /* ACTIVE ROOM LOBBY */
            <div className="space-y-4">
              {/* Room code + format bar */}
              <div className="p-3 rounded-[5px] steel-recessed border-[#324a5f] flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div>
                    <div className="text-[10px] font-display uppercase tracking-[0.1em] text-[#8fa7ba]">
                      Код комнаты
                    </div>
                    <div className="font-led text-xl sm:text-2xl font-bold tracking-[0.2em] text-[#8fe2fc]">
                      {room.roomCode}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleCopyCode}
                    className="h-9 px-2.5 rounded-[4px] bg-[#14202c] border border-[#304558] hover:border-[#6cb8d6] flex items-center gap-1.5 text-xs text-[#b4d6ea] cursor-pointer"
                  >
                    {copiedCode ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-[#6ee7b7]" />
                        <span>Скопировано</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Копировать</span>
                      </>
                    )}
                  </button>
                </div>

                {/* Format display / toggle */}
                {isHost ? (
                  <div className="flex items-center gap-1 p-0.5 rounded-[4px] bg-[#090e15] border border-[#2a3b4d]">
                    <button
                      type="button"
                      onClick={() => {
                        sound.playUiClick();
                        onlineClient.setFormat('custom_15');
                      }}
                      className={`px-2.5 py-1 rounded-[3px] text-xs font-display font-semibold uppercase cursor-pointer ${
                        room.format === 'custom_15'
                          ? 'bg-[#173647] text-[#eef8fb]'
                          : 'text-[#8ea5b9] hover:text-white'
                      }`}
                    >
                      Битва (15×15)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        sound.playUiClick();
                        onlineClient.setFormat('all_cards');
                      }}
                      className={`px-2.5 py-1 rounded-[3px] text-xs font-display font-semibold uppercase cursor-pointer ${
                        room.format === 'all_cards'
                          ? 'bg-[#36171d] text-[#fcebe8]'
                          : 'text-[#8ea5b9] hover:text-white'
                      }`}
                    >
                      Куча-мала (1×1)
                    </button>
                  </div>
                ) : (
                  <span className="px-3 py-1 rounded-[4px] bg-[#0f1a24] border border-[#2d4559] font-display text-xs uppercase text-[#c7dcec]">
                    {room.format === 'custom_15'
                      ? 'Битва (15×15)'
                      : 'Куча-мала (1×1)'}
                  </span>
                )}
              </div>

              {/* Players Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {[
                  { label: 'Игрок 1 (Хост)', player: room.players.player1, isMe: room.myRole === 'player1' },
                  { label: 'Игрок 2', player: room.players.player2, isMe: room.myRole === 'player2' },
                ].map((slot) => {
                  const p = slot.player;
                  const fMeta = p ? FACTIONS.find((f) => f.id === p.side) : undefined;
                  return (
                    <div
                      key={slot.label}
                      className={`p-3 rounded-[5px] border flex flex-col gap-2 ${
                        p?.ready
                          ? 'bg-[#0e231c] border-[#34d399]/70'
                          : 'bg-[#0c131c] border-[#293a4b]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-[10px] font-display uppercase tracking-[0.08em] text-[#8ea5b9]">
                        <span>{slot.label}{slot.isMe ? ' · Вы' : ''}</span>
                        {p && (
                          <span
                            className={`px-1.5 py-0.5 rounded-[3px] font-led ${
                              p.ready
                                ? 'bg-[#143c2e] text-[#6ee7b7]'
                                : 'bg-[#1a2430] text-[#9eb3c4]'
                            }`}
                          >
                            {p.ready ? 'ГОТОВ' : 'ВЫБИРАЕТ'}
                          </span>
                        )}
                      </div>

                      {p ? (
                        <div className="flex items-center gap-2.5">
                          <ProfileFrameAvatar
                            avatarId={p.avatarId}
                            frameId={p.frameId}
                            size="sm"
                          />
                          <div className="min-w-0 flex-1">
                            <div className="font-display text-sm font-bold text-[#eef6fc] truncate">
                              {p.nickname}
                            </div>
                            <div className="text-xs text-[#9cb3c7]">
                              LVL {p.level} ·{' '}
                              <span className={fMeta?.accent}>
                                {fMeta?.label ?? p.side}
                              </span>
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="h-12 flex items-center justify-center text-xs text-[#7990a6] italic">
                          Ожидание подключения второго игрока...
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* My faction switch in lobby */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-xs uppercase tracking-[0.08em] text-[#9cb2c7]">
                    Ваша фракция в этом бою
                  </span>
                  {room.format === 'custom_15' && (
                    <button
                      type="button"
                      onClick={() => {
                        sound.playUiClick();
                        onOpenDeckBuilder(currentSideForBuilder);
                      }}
                      className="inline-flex items-center gap-1 text-xs text-[#7fd0ea] hover:text-[#b2e8fa] cursor-pointer"
                    >
                      <SlidersHorizontal className="w-3.5 h-3.5" />
                      <span>Колода (15 карт)</span>
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-3 gap-2">
                  {FACTIONS.map((f) => {
                    const playable = isFactionDeckPlayable(economy, f.id);
                    const active = mePlayer?.side === f.id;
                    const Icon = f.icon;
                    return (
                      <button
                        key={f.id}
                        type="button"
                        disabled={!playable}
                        onClick={() => {
                          if (!playable) return;
                          sound.playUiClick();
                          onlineClient.setSide(f.id);
                        }}
                        className={`p-2 rounded-[4px] border text-left transition-colors ${
                          !playable
                            ? 'opacity-50 cursor-not-allowed bg-[#0a0f15] border-[#1f2c38]'
                            : active
                            ? `cursor-pointer ${f.activeCls}`
                            : 'cursor-pointer bg-[#0e151d] border-[#293847] text-[#9eb2c4] hover:border-[#4b657d]'
                        }`}
                      >
                        <div className="flex items-center gap-1.5 font-display text-[11px] sm:text-xs font-bold uppercase truncate">
                          <Icon className={`w-3.5 h-3.5 shrink-0 ${active ? f.accent : 'text-[#6c7f91]'}`} />
                          <span className="truncate">{f.label}</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        {room && (
          <footer className="shrink-0 px-3 sm:px-5 py-2.5 bg-[#0b1118] border-t border-[#2a3a4a] flex items-center justify-between gap-2">
            <GameButton
              variant="secondary"
              size="sm"
              onClick={() => {
                sound.playUiClick();
                onlineClient.leaveRoom();
              }}
            >
              Покинуть комнату
            </GameButton>

            <GameButton
              variant={mePlayer?.ready ? 'crimson' : 'emerald'}
              size="md"
              withOrnaments
              disabled={!oppPlayer || !canPlayMyFaction}
              onClick={() => {
                sound.playSelect();
                onlineClient.setReady(!mePlayer?.ready);
              }}
            >
              <Swords className="w-4 h-4" />
              <span>
                {!oppPlayer
                  ? 'Ждём соперника...'
                  : mePlayer?.ready
                  ? 'Отменить готовность'
                  : 'Готов к бою!'}
              </span>
            </GameButton>
          </footer>
        )}
      </div>
    </div>
  );
};
