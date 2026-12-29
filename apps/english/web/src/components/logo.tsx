import { useEffect, useState } from 'react';
import logoDark from '../assets/hightalk-logo-dark.webp';
import logoLight from '../assets/hightalk-logo.webp';

function isDarkTheme() {
  return (
    typeof document !== 'undefined' &&
    document.documentElement.classList.contains('dark')
  );
}

export function Logo() {
  const [dark, setDark] = useState(isDarkTheme);

  useEffect(() => {
    const root = document.documentElement;
    const observer = new MutationObserver(() => {
      setDark(root.classList.contains('dark'));
    });
    observer.observe(root, { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
  }, []);

  return (
    <img
      className="ht-logo"
      src={dark ? logoDark : logoLight}
      width="164"
      height="60"
      alt="HighTalk – הרבה יותר מאנגלית"
    />
  );
}
