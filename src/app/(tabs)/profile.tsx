import { Redirect } from 'expo-router';

// Redirect /profile to /settings
export default function ProfileRedirect() {
  return <Redirect href="/settings" />;
}
