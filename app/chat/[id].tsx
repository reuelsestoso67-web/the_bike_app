import { useFocusEffect, Stack, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  AppState,
  FlatList,
  Pressable,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { Text } from '../../components/Text';
import { useKeyboardState } from 'react-native-keyboard-controller';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '../../components/Button';
import { PaperPlaneRight } from '../../components/icons';
import { KeyboardSpace } from '../../components/KeyboardSpace';
import { Message } from '../../components/Message';
import { PeopleStack } from '../../components/PeopleStack';
import { ReportSheet } from '../../components/ReportSheet';
import { colors, fonts, space, TOUCH } from '../../constants/theme';
import { getActivity, joinedOf } from '../../lib/activities';
import {
  type ChatMessage,
  deleteMessage,
  listMessages,
  sendMessage,
  watchMessages,
} from '../../lib/chat';
import { confirmBlock, type ReportTarget } from '../../lib/safety';
import { useSession } from '../../lib/session';

export default function Chat() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const userId = useSession().session?.user.id;
  const insets = useSafeAreaInsets();
  // The keyboard already covers the system bar, so its inset is only for when closed.
  const keyboardOpen = useKeyboardState((k) => k.isVisible);
  const [messages, setMessages] = useState<ChatMessage[] | null>(null);
  const [member, setMember] = useState(true);
  const [live, setLive] = useState(true);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [report, setReport] = useState<ReportTarget | null>(null);
  const [heading, setHeading] = useState({ title: 'Group chat', members: 0 });

  const load = useCallback(async () => {
    try {
      const [activity, list] = await Promise.all([getActivity(id), listMessages(id)]);
      setMember(
        activity.host_id === userId || joinedOf(activity).some((p) => p.user_id === userId),
      );
      setMessages(list);
      setHeading({ title: activity.title, members: joinedOf(activity).length + 1 });
      setError(null);
    } catch {
      setError('Could not load the chat. Check your connection.');
    }
  }, [id, userId]);

  useFocusEffect(
    useCallback(() => {
      load();
      const stop = watchMessages(id, load, setLive);
      // Android may drop the connection in the background.
      const app = AppState.addEventListener('change', (s) => s === 'active' && load());
      return () => {
        stop();
        app.remove();
      };
    }, [id, load]),
  );

  async function send() {
    const body = draft.trim();
    if (!body || !userId || sending) return;
    setSending(true);
    try {
      await sendMessage(id, userId, body);
      setDraft('');
      await load();
    } catch {
      // The text stays in the box so it can be sent again.
      setError('Message not sent. Try again.');
    }
    setSending(false);
  }

  function actions(m: ChatMessage) {
    if (!userId) return;
    const name = m.author?.full_name || 'this member';
    if (m.user_id === userId) {
      Alert.alert('Your message', undefined, [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () =>
            deleteMessage(m.id)
              .then(load)
              .catch(() => setError('Could not delete.')),
        },
      ]);
      return;
    }
    Alert.alert(name, undefined, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Report', onPress: () => setReport({ message_id: m.id }) },
      { text: 'Block', onPress: () => confirmBlock(userId, { id: m.user_id, name }, load) },
    ]);
  }

  return (
    <KeyboardSpace>
      <Stack.Screen
        options={{
          headerTitle: () => (
            <View>
              <Text style={styles.headerTitle} numberOfLines={1}>
                {heading.title}
              </Text>
              {heading.members > 0 && (
                <Text style={styles.time2}>{heading.members} members</Text>
              )}
            </View>
          ),
        }}
      />
      {!live && member && <Text style={styles.notice}>Reconnecting to live updates…</Text>}
      {!messages ? (
        <View style={styles.center}>
          {error ? (
            <Button variant="link" title="Retry" onPress={load} />
          ) : (
            <ActivityIndicator size="large" />
          )}
        </View>
      ) : !member ? (
        <View style={styles.center}>
          <Message text="Join this activity to use its chat." />
        </View>
      ) : messages.length === 0 ? (
        <View style={styles.center}>
          <Message text="No messages yet. Say hello." />
        </View>
      ) : (
        <FlatList
          inverted
          data={messages}
          keyExtractor={(m) => m.id}
          contentContainerStyle={styles.list}
          keyboardShouldPersistTaps="handled"
          renderItem={({ item }) => {
            const mine = item.user_id === userId;
            const name = item.author?.full_name || 'Member';
            return (
              <View style={[styles.messageRow, mine && styles.mineRow]}>
                {!mine && <PeopleStack names={[name]} />}
                <Pressable
                  onLongPress={() => actions(item)}
                  accessibilityHint="Hold for options"
                  style={[styles.bubble, mine && styles.mine]}>
                  {!mine && <Text style={styles.author}>{name}</Text>}
                  <Text style={styles.body}>{item.body}</Text>
                  <Text style={styles.time}>
                    {new Date(item.created_at).toLocaleTimeString('en-PH', {
                      hour: 'numeric',
                      minute: '2-digit',
                    })}
                  </Text>
                </Pressable>
              </View>
            );
          }}
        />
      )}
      <Message text={error} error />
      {member && messages && (
        <>
          <Text style={styles.hint}>Hold a message to report or block.</Text>
          <View style={[styles.inputRow, { paddingBottom: space.sm + (keyboardOpen ? 0 : insets.bottom) }]}>
            <TextInput
              style={styles.input}
              value={draft}
              onChangeText={setDraft}
              placeholder="Message"
              placeholderTextColor={colors.muted}
              accessibilityLabel="Message"
              maxLength={1000}
              multiline
            />
            <Pressable
              style={styles.send}
              onPress={send}
              disabled={sending || !draft.trim()}
              accessibilityRole="button"
              accessibilityLabel="Send">
              {sending ? (
                <ActivityIndicator color={colors.onPrimary} />
              ) : (
                <PaperPlaneRight size={22} color={colors.onPrimary} weight="fill" />
              )}
            </Pressable>
          </View>
        </>
      )}
      {userId && <ReportSheet userId={userId} target={report} onClose={() => setReport(null)} />}
    </KeyboardSpace>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: 'center', padding: space.lg },
  notice: { textAlign: 'center', color: colors.muted, padding: 4 },
  list: { padding: space.md, gap: space.sm },
  bubble: {
    flexShrink: 1,
    padding: 10,
    borderRadius: 14,
    backgroundColor: colors.card,
  },
  messageRow: { flexDirection: 'row', gap: 8, maxWidth: '88%', alignSelf: 'flex-start' },
  mineRow: { alignSelf: 'flex-end' },
  mine: { backgroundColor: colors.primarySoft },
  author: { fontSize: 13, fontWeight: '700', color: colors.text },
  body: { fontSize: 16, lineHeight: 22, color: colors.text },
  time: { fontSize: 11, color: colors.muted, alignSelf: 'flex-end' },
  headerTitle: { fontSize: 17, fontWeight: '800', color: colors.text, maxWidth: 240 },
  time2: { fontSize: 12, color: colors.muted },
  hint: { fontSize: 12, color: colors.muted, textAlign: 'center' },
  inputRow: { flexDirection: 'row', alignItems: 'flex-end', gap: space.sm, padding: space.sm },
  input: {
    flex: 1,
    minHeight: TOUCH,
    maxHeight: 120,
    backgroundColor: colors.surface,
    borderRadius: TOUCH / 2,
    paddingHorizontal: space.md,
    fontSize: 16,
    fontFamily: fonts.regular,
    color: colors.text,
  },
  send: {
    width: TOUCH,
    height: TOUCH,
    borderRadius: TOUCH / 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
  },
});
