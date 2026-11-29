import { cn } from '@learn-english/ui/lib/utils';
import logo from '../assets/hightalk-logo.png';
import darkLogo from '../assets/hightalk-logo-dark.png';

// Only the words and the paper plane, on a transparent background. The dark
// theme uses a copy with white lettering in place of the navy.
export function Logo({ className }: { className: string }) {
  return (
    <>
      <img
        src={logo}
        alt="Hightalk Logo"
        className={cn(className, 'dark:hidden')}
      />
      <img
        src={darkLogo}
        alt="Hightalk Logo"
        className={cn(className, 'hidden dark:block')}
      />
    </>
  );
}
