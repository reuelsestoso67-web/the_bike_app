import { useState } from 'react';
import { Button } from './Button';
import { Field } from './Field';
import { Message } from './Message';

// Facebook is off for now: restore the commented lines to bring it back.
// import { connectFacebook } from '../lib/auth';
// import { useSession } from '../lib/session';
import { setPassword } from '../lib/auth';

export function LoginMethods() {
  // const { session } = useSession();
  // const hasFacebook = session?.user.identities?.some((i) => i.provider === 'facebook');
  const [password, setPasswordText] = useState('');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setMessage(null);
    try {
      await action();
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'Something went wrong.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      {/* {hasFacebook ? (
        <Message text="Facebook connected" />
      ) : (
        <Button variant="link" title="Connect Facebook" onPress={() => run(connectFacebook)} />
      )} */}
      <Field
        label="New password"
        password
        value={password}
        onChangeText={setPasswordText}
        autoComplete="new-password"
      />
      <Message text={message} />
      <Button
        title="Change password"
        loading={busy}
        disabled={!password}
        onPress={() =>
          run(async () => {
            await setPassword(password);
            setPasswordText('');
            setMessage('Password saved.');
          })
        }
      />
    </>
  );
}
