export type VaultState = 'idle' | 'email-focus' | 'password-focus' | 'authenticating' | 'invalid' | 'success' | 'offline' | 'recovery' | 'locked';

export function VaultIllustration({ state }: { state: VaultState }) {
  return <svg className={`vault-illustration vault-${state}`} viewBox="0 0 180 144" aria-hidden="true" focusable="false">
    <rect x="21" y="14" width="138" height="116" rx="8" className="vault-body" />
    <rect x="31" y="24" width="118" height="96" rx="5" className="vault-door" />
    <rect x="52" y="43" width="76" height="56" rx="4" className="vault-screen" />
    <path className="vault-symbol" d="M74 71h8v-8h16v8h8v8H98v8H82v-8h-8z" />
    <circle cx="139" cy="73" r="4" className="vault-light" />
    <path d="M41 120h98" className="vault-base" />
  </svg>;
}
