import { useAuth, SignIn } from "@clerk/react";
import { setTokenGetter } from "../api";

export default function AuthGate({ children }) {
  const { isLoaded, isSignedIn, getToken } = useAuth();
  setTokenGetter(getToken);

  if (!isLoaded) {
    return <p className="p-6 text-sm text-gray-500">Loading…</p>;
  }
  if (!isSignedIn) {
    return (
      <div className="flex h-screen items-center justify-center bg-white dark:bg-gray-950">
        <SignIn />
      </div>
    );
  }
  return children;
}
