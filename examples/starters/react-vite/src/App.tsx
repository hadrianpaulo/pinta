import { useEffect, useRef, useState } from 'react';
import '@pinta/ui/pinta.css';
import { bindPintaEvents, registerPintaForReact } from '@pinta/ui/react';
import { initPintaEnvironment, setTheme } from '@pinta/ui/environment';

registerPintaForReact();

export function App() {
  const [otp, setOtp] = useState('');
  const otpRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const stopEnv = initPintaEnvironment();
    setTheme('araw');
    const stopEvents = bindPintaEvents(otpRef.current, {
      onPtInput: (e) => setOtp(e.detail.value),
    });
    return () => {
      stopEvents();
      stopEnv();
    };
  }, []);

  return (
    <main className="pt-app pt-container pt-stack" style={{ paddingBlock: '2rem' }}>
      <pt-card variant="bato" accent="loko" padding="lg">
        <h1 slot="header" className="pt-display">Pinta + React Starter</h1>
        <pt-otp-input ref={otpRef} label="Enter 6-digit SMS code"></pt-otp-input>
        <p className="pt-muted">Current value: {otp || 'empty'}</p>
        <pt-button variant="primary">Verify</pt-button>
      </pt-card>
    </main>
  );
}
