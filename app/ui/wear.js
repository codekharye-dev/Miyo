// Miyo-nun geyimləri: həm app, həm də ekrandakı pişik istifadə edir.
const WEAR = [["", "Geyimsiz", 0, ""],
  ["bant", "Bant", 3, '<path d="M98 20c-9-9-19-7-18 1s10 9 18 3c7 7 18 6 18-3s-10-10-18-1Z" fill="#B3324E"/><circle cx="98" cy="22" r="4.5" fill="#8A2039"/>'],
  ["eynek", "Eynək", 8, '<g fill="#fff" fill-opacity=".22" stroke="#3A2411" stroke-width="3.6"><circle cx="40" cy="66" r="16"/><circle cx="84" cy="66" r="16"/><path d="M56 64q6-5 12 0M24 62l-14-4M100 62l14-4" fill="none"/></g>'],
  ["qulaqliq", "Qulaqlıq", 15, '<path d="M9 66C2 6 38-2 62-2s60 8 53 68" fill="none" stroke="#6A5FD0" stroke-width="7" stroke-linecap="round"/><rect x="0" y="54" width="17" height="32" rx="8" fill="#4F43C0"/><rect x="107" y="54" width="17" height="32" rx="8" fill="#4F43C0"/>'],
  ["papaq", "Papaq", 25, '<path d="M26 36C28 2 44-10 62-10s34 12 36 46Z" fill="#2F7F73"/><rect x="20" y="28" width="84" height="16" rx="8" fill="#F3EDE2"/><circle cx="62" cy="-13" r="9" fill="#F3EDE2"/>'],
  ["tac", "Tac", 50, '<path d="M34 32L28 2l18 13L62-8l16 23L96 2l-6 30Z" fill="#E3B23C" stroke="#A97A17" stroke-width="2.5" stroke-linejoin="round"/><circle cx="62" cy="20" r="4.5" fill="#B3324E"/><circle cx="43" cy="23" r="3" fill="#4F43C0"/><circle cx="81" cy="23" r="3" fill="#4F43C0"/>']];
const wearSvg = (id) => WEAR.find(([w]) => w === id)?.[3] || "";
