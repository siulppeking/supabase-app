import { useEffect, useState } from "react";
import { supabase } from "./supabaseClient";
import Login from "./Login";
import Categoria from "./Categoria";

export default function App() {
  const [session, setSession] = useState(null);

  useEffect(() => {
    const loadSession = async () => {
      const { data } = await supabase.auth.getSession();
      setSession(data.session);
    };
    loadSession();

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
    });

    return () => listener.subscription.unsubscribe();
  }, []);

  const logout = async () => {
    await supabase.auth.signOut();
  };

  return (
    <div style={{ padding: 20 }}>
      {!session ? (
        <Login />
      ) : (
        <>
          <button onClick={logout} style={{ float: "right" }}>
            Cerrar sesión
          </button>
          <Categoria />
        </>
      )}
    </div>
  );
}
