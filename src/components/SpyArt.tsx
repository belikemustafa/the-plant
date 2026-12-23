import type { ClueIconId, SpyAvatarId } from '../../worker/types';

export const SPY_AVATARS: Array<{ id: SpyAvatarId; label: string; bg: string }> = [
  { id: 'trench', label: 'Agent', bg: '#F3EAD8' },
  { id: 'fedora', label: 'Shadow', bg: '#E3A638' },
  { id: 'shades', label: 'Viper', bg: '#D93829' },
  { id: 'bob', label: 'Cipher', bg: '#F3EAD8' },
  { id: 'beret', label: 'Muse', bg: '#E3A638' },
  { id: 'collar', label: 'Rook', bg: '#D93829' },
  { id: 'scarf', label: 'Echo', bg: '#F3EAD8' },
  { id: 'monocle', label: 'Baron', bg: '#E3A638' }
];

const AVATAR_BG: Record<SpyAvatarId, string> = Object.fromEntries(
  SPY_AVATARS.map((a) => [a.id, a.bg])
) as Record<SpyAvatarId, string>;

export function SpyAvatar({
  avatarId,
  size = 56,
  ringColor
}: {
  avatarId: SpyAvatarId;
  size?: number;
  ringColor?: string;
}) {
  const fill = AVATAR_BG[avatarId] ?? '#F3EAD8';
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      aria-hidden="true"
      style={{ display: 'block', flexShrink: 0 }}
    >
      {ringColor && (
        <polygon
          points="19,2 45,2 62,19 62,45 45,62 19,62 2,45 2,19"
          fill={ringColor}
        />
      )}
      <polygon
        points={
          ringColor
            ? '21,6 43,6 58,21 58,43 43,58 21,58 6,43 6,21'
            : '19,3 45,3 61,19 61,45 45,61 19,61 3,45 3,19'
        }
        fill={fill}
      />
      {avatarId === 'trench' && (
        <g fill="#141312">
          <path d="M12 27c8-4 32-4 40 0l-6-4-3-10-11 2-11-2-3 10-6 4z" />
          <path d="M23 30c1 7 4 11 9 11s8-4 9-11H23z" />
          <path d="M14 55l5-15 13 8 13-8 5 15H14z" />
        </g>
      )}
      {avatarId === 'fedora' && (
        <g fill="#141312">
          <path d="M12 24l40-3-7-3-4-8-10 2-9-1-4 9-6 4z" />
          <path d="M21 25h22l-3 15-8 3-8-3-3-15z" />
          <rect x="23" y="28" width="7" height="4" fill={fill} />
          <rect x="34" y="28" width="7" height="4" fill={fill} />
          <path d="M13 56l7-14 12 7 12-7 7 14H13z" />
        </g>
      )}
      {avatarId === 'shades' && (
        <g fill="#141312">
          <path d="M18 37c0-14 5-23 14-23s14 9 14 23l-5 4H23l-5-4z" />
          <path d="M23 26h18v12c0 4-4 7-9 7s-9-3-9-7V26z" fill={fill} />
          <path d="M23 27h8v5h-8zm10 0h8v5h-8z" fill="#141312" />
          <path d="M16 56l6-12h20l6 12H16z" />
        </g>
      )}
      {avatarId === 'bob' && (
        <g fill="#141312">
          <path d="M22 14h18l5 9-3 14-6 3v5l10 11H18l7-11v-6l-4-2-2-14 3-9z" />
          <polygon points="27,24 38,24 36,30 28,30" fill={fill} />
        </g>
      )}
      {avatarId === 'beret' && (
        <g fill="#141312">
          <path d="M15 24c4-9 18-13 31-8 4 2 4 8-1 10l-30-2z" />
          <circle cx="32" cy="34" r="9" />
          <path d="M17 56l5-13h20l5 13H17z" />
        </g>
      )}
      {avatarId === 'collar' && (
        <g fill="#141312">
          <polygon points="22,16 42,14 44,30 32,36 20,30" />
          <polygon points="12,56 18,34 29,44 35,44 46,34 52,56" />
          <rect x="24" y="22" width="16" height="4" fill={fill} />
        </g>
      )}
      {avatarId === 'scarf' && (
        <g fill="#141312">
          <path d="M19 34c0-12 5-20 13-20s13 8 13 20l-4 3H23l-4-3z" />
          <path d="M24 25h16v11c0 3-4 6-8 6s-8-3-8-6V25z" fill={fill} />
          <polygon points="20,42 44,42 42,56 22,56" />
          <polygon points="22,41 42,41 39,47 36,56 30,56 32,47 22,47" fill="#E3A638" />
        </g>
      )}
      {avatarId === 'monocle' && (
        <g fill="#141312">
          <polygon points="21,11 43,11 45,22 19,22" />
          <rect x="14" y="21" width="36" height="4" />
          <path d="M22 25h20l-2 15-8 4-8-4-2-15z" />
          <circle cx="37" cy="31" r="4.5" fill={fill} stroke="#141312" strokeWidth="2" />
          <path d="M16 56l6-12h20l6 12H16z" />
        </g>
      )}
    </svg>
  );
}

export function ShhhIcon({ size = 34 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true" style={{ flexShrink: 0 }}>
      <path d="M6 19l36-2-6-3-4-8-10 2-8-1-3 8-5 4z" fill="#141312" />
      <path d="M14 21h20l-2 14-8 4-8-4-2-14z" fill="#141312" />
      <path d="M8 45l6-11 10 6 10-6 6 11H8z" fill="#141312" />
      <rect x="22" y="27" width="4" height="14" rx="2" fill="#F3EAD8" />
    </svg>
  );
}

export function ClueIcon({ iconId, size = 34 }: { iconId: ClueIconId; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" fill="currentColor" aria-hidden="true">
      {iconId === 'toothbrush' && (
        <path d="M8 31l19-19 3 3-19 19-3-3zm19-21l3-3 6 6-3 3-6-6zm-3 3l2-2 5 5-2 2-5-5z" />
      )}
      {iconId === 'bowl' && (
        <path d="M28 8l3 2-6 9h9c0 8-6 14-14 14S6 27 6 19h15l7-11zM14 15a2 2 0 110 4 2 2 0 010-4zm5-2a2 2 0 110 4 2 2 0 010-4z" />
      )}
      {iconId === 'pizza' && (
        <path d="M20 5l14 27-28 0L20 5zm0 8a2.5 2.5 0 100 5 2.5 2.5 0 000-5zm-4 10a2.5 2.5 0 100 5 2.5 2.5 0 000-5zm8-1a2 2 0 100 4 2 2 0 000-4z" />
      )}
      {iconId === 'plant' && (
        <path d="M12 25h16l-2 10H14l-2-10zm7 0V14c-6 0-10-4-10-9 5 0 9 3 10 8 1-5 5-8 10-8 0 5-4 9-10 9v11z" />
      )}
      {iconId === 'fedora' && (
        <path d="M4 25c8-4 24-4 32 0l-5-3-3-10-8 2-8-2-3 10-5 3zm2 3c9-3 19-3 28 0l-2 3c-8-2-16-2-24 0l-2-3z" />
      )}
      {iconId === 'magnifying-glass' && (
        <path d="M17 6a11 11 0 107 19.5l8 8 3-3-8-8A11 11 0 0017 6zm0 4a7 7 0 110 14 7 7 0 010-14z" />
      )}
      {iconId === 'envelope' && (
        <path d="M5 10h30v20H5V10zm3 3l12 9 12-9H8zm0 14h24V16l-12 9-12-9v11z" />
      )}
      {iconId === 'dossier' && (
        <path d="M5 10h11l3 4h16v18H5V10zm5 10v3h14v-3H10zm0 6v3h20v-3H10z" />
      )}
      {iconId === 'key' && (
        <path d="M13 12a8 8 0 106.9 12H26v4h4v-4h5v-4H19.9A8 8 0 0013 12zm0 5a3 3 0 110 6 3 3 0 010-6z" />
      )}
      {iconId === 'fingerprint' && (
        <path d="M20 6c-7.5 0-13 5.5-13 13v6h3v-6c0-5.8 4.2-10 10-10s10 4.2 10 10v4h3v-4c0-7.5-5.5-13-13-13zm0 5c-4.7 0-8 3.3-8 8v9h3v-9c0-3 2-5 5-5s5 2 5 5v7h3v-7c0-4.7-3.3-8-8-8zm0 5a3 3 0 00-3 3v12h3V19a1 1 0 012 0v9h3v-9a3 3 0 00-3-3z" />
      )}
      {iconId === 'briefcase' && (
        <path d="M14 8h12v5h9v20H5V13h9V8zm3 3v2h6v-2h-6zm-9 10h24v2H8v-2z" />
      )}
      {iconId === 'camera' && (
        <path d="M14 9h12l2 4h7v19H5V13h7l2-4zm6 7a6.5 6.5 0 100 13 6.5 6.5 0 000-13zm0 3.5a3 3 0 110 6 3 3 0 010-6z" />
      )}
      {iconId === 'coffee' && (
        <path d="M7 13h20v4h3a5 5 0 010 10h-3v1a6 6 0 01-6 6h-8a6 6 0 01-6-6V13zm20 7v4h3a2 2 0 000-4h-3zM12 6h3v5h-3V6zm7 0h3v5h-3V6z" />
      )}
      {iconId === 'crown' && (
        <path d="M5 30l3-17 8 7 4-11 4 11 8-7 3 17H5zm0 3h30v3H5v-3z" />
      )}
      {iconId === 'globe' && (
        <path d="M20 5a15 15 0 100 30 15 15 0 000-30zm0 3c2.4 0 4.6 4.7 5 10.5H15C15.4 12.7 17.6 8 20 8zm-7.5 1.7C11.4 12 10.7 15.1 10.6 18.5H8.1a12 12 0 014.4-8.8zm15 0a12 12 0 014.4 8.8h-2.5c-.1-3.4-.8-6.5-1.9-8.8zM8.1 21.5h2.5c.1 3.4.8 6.5 1.9 8.8a12 12 0 01-4.4-8.8zm6.9 0h10c-.4 5.8-2.6 10.5-5 10.5s-4.6-4.7-5-10.5zm14.4 0h2.5a12 12 0 01-4.4 8.8c1.1-2.3 1.8-5.4 1.9-8.8z" />
      )}
      {iconId === 'music' && (
        <path d="M16 9l17-3v20.5a5.5 5.5 0 11-3-4.9V13l-11 2v13.5a5.5 5.5 0 11-3-4.9V9z" />
      )}
      {iconId === 'coin' && (
        <path d="M20 5a15 15 0 100 30 15 15 0 000-30zm2 22v2h-4v-2c-2.5-.3-4.4-1.6-4.7-3.8h3.2c.3 1 1.4 1.6 3.5 1.6 1.7 0 2.7-.5 2.7-1.4 0-.9-.9-1.3-3.2-1.8-3.5-.7-5.6-1.8-5.6-4.5 0-2.2 1.7-3.7 4.1-4.1V11h4v2c2.1.3 3.7 1.4 4.1 3.5h-3.1c-.3-.8-1.1-1.3-2.9-1.3-1.5 0-2.4.5-2.4 1.3 0 .8.8 1.2 3.1 1.7 3.6.7 5.7 1.8 5.7 4.6 0 2.4-1.8 3.9-4.4 4.2z" />
      )}
      {iconId === 'bolt' && (
        <path d="M22 4L9 22h9l-2 14 15-19h-9l0-13z" />
      )}
      {iconId === 'paw' && (
        <path d="M12 17a3.5 3.5 0 110-7 3.5 3.5 0 010 7zm8-3a3.5 3.5 0 110-7 3.5 3.5 0 010 7zm8 3a3.5 3.5 0 110-7 3.5 3.5 0 010 7zm4 8a3 3 0 110-6 3 3 0 010 6zm-12-4c5.5 0 9 3.6 9 7.5 0 2.8-2.2 4.5-5.5 4.5-1.5 0-2.5-.5-3.5-.5s-2 .5-3.5.5C13.2 33 11 31.3 11 28.5c0-3.9 3.5-7.5 9-7.5z" />
      )}
      {iconId === 'phone' && (
        <path d="M12 5h16v30H12V5zm3 4v19h10V9H15zm5 21.5a1.5 1.5 0 100 3 1.5 1.5 0 000-3z" />
      )}
    </svg>
  );
}

export function SoundIcon({ muted }: { muted: boolean }) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="square">
      <polygon points="4,9 9,9 14,5 14,19 9,15 4,15" fill="currentColor" />
      {muted ? (
        <path d="M18 9l4 6m0-6l-4 6" />
      ) : (
        <path d="M18 8.5c1.5 1.5 1.5 5.5 0 7M20.5 6c2.5 3 2.5 9 0 12" />
      )}
    </svg>
  );
}
