// src/components/Categoria.jsx
import React, { useEffect, useState } from "react";
import { supabase } from "./supabaseClient";

export default function Categoria() {
  const [categorias, setCategorias] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState(null);

  const [sigla, setSigla] = useState("");
  const [nombre, setNombre] = useState("");
  const [estado, setEstado] = useState("A");

  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(false);

  // -------------------------
  // Sesión: obtener y escuchar cambios
  // -------------------------
  useEffect(() => {
    const getSession = async () => {
      const { data } = await supabase.auth.getSession();
      setSession(data?.session ?? null);
    };
    getSession();

    const { data: listener } = supabase.auth.onAuthStateChange((_event, newSession) => {
      setSession(newSession);
    });

    return () => listener.subscription.unsubscribe();
  }, []);

  // -------------------------
  // Cargar categorías SOLO cuando exista session
  // -------------------------
  useEffect(() => {
    if (!session) {
      setCategorias([]);
      return;
    }

    const loadCategorias = async () => {
      setLoading(true);
      const { data, error } = await supabase
        .from("categorias")
        .select("*")
        .eq("user_id", session.user.id)
        .order("created_at", { ascending: false });

      if (error) {
        console.error("Error cargando categorías:", error);
        alert("Error al cargar categorías (revisa consola).");
      } else {
        setCategorias(data || []);
      }
      setLoading(false);
    };

    loadCategorias();
  }, [session]);

  // -------------------------
  // Abrir formulario para nuevo
  // -------------------------
  const handleAdd = () => {
    setEditId(null);
    setSigla("");
    setNombre("");
    setEstado("A");
    setShowForm(true);
  };

  // -------------------------
  // Abrir formulario para editar
  // -------------------------
  const handleEdit = (cat) => {
    setEditId(cat.id);
    setSigla(cat.sigla);
    setNombre(cat.nombre);
    setEstado(cat.estado);
    setShowForm(true);
  };

  // -------------------------
  // Eliminar (usa user_id en where)
  // -------------------------
  const handleDelete = async (id) => {
    if (!session) {
      alert("No autenticado");
      return;
    }
    if (!confirm("¿Eliminar categoría?")) return;

    const { error } = await supabase
      .from("categorias")
      .delete()
      .eq("id", id)
      .eq("user_id", session.user.id);

    if (error) {
      console.error("Eliminar error:", error);
      alert("Error al eliminar o no autorizado.");
      return;
    }

    // refrescar
    setCategorias((prev) => prev.filter((c) => c.id !== id));
  };

  // -------------------------
  // Guardar (insert / update) — incluye user_id en insert y verifica user_id en update
  // -------------------------
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!session) {
      alert("No autenticado");
      return;
    }

    if (!sigla.trim() || !nombre.trim()) {
      alert("Completa sigla y nombre");
      return;
    }

    const payload = { sigla: sigla.trim(), nombre: nombre.trim(), estado };

    if (editId) {
      // UPDATE (aseguramos que solo el dueño pueda actualizar)
      const { error } = await supabase
        .from("categorias")
        .update({
          ...payload,
          updated_at: new Date().toISOString()
        })
        .eq("id", editId)
        .eq("user_id", session.user.id);

      if (error) {
        console.error("Update error:", error);
        alert("Error al actualizar o no autorizado.");
        return;
      }

      // refrescar la lista localmente
      setCategorias((prev) =>
        prev.map((c) => (c.id === editId ? { ...c, ...payload } : c))
      );
    } else {
      // INSERT (mandar user_id explícito)
      const { data, error } = await supabase
        .from("categorias")
        .insert([
          {
            ...payload,
            user_id: session.user.id
          }
        ])
        .select()
        .single();

      if (error) {
        console.error("Insert error:", error);
        // caso típico: sigla duplicada o RLS
        alert("Error al crear (revisa consola).");
        return;
      }

      // anexar nuevo registro al listado
      setCategorias((prev) => [data, ...prev]);
    }

    // limpiar y ocultar formulario
    setShowForm(false);
    setEditId(null);
    setSigla("");
    setNombre("");
    setEstado("A");
  };

  // -------------------------
  // UI: si no hay sesión pedir login
  // -------------------------
  if (!session) {
    return <p style={{ padding: 20 }}>No autenticado. Inicia sesión para ver/gestionar categorías.</p>;
  }

  return (
    <div style={{ padding: "20px" }}>
      <h2>Categorías</h2>

      <button onClick={handleAdd}>Agregar Categoría</button>

      {loading ? (
        <p>Cargando...</p>
      ) : (
        <>
          <table border="1" cellPadding="8" style={{ marginTop: "15px", width: "100%" }}>
            <thead>
              <tr>
                <th>Sigla</th>
                <th>Nombre</th>
                <th>Estado</th>
                <th>Creado</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {categorias.map((c) => (
                <tr key={c.id}>
                  <td>{c.sigla}</td>
                  <td>{c.nombre}</td>
                  <td>{c.estado}</td>
                  <td>{new Date(c.created_at).toLocaleString()}</td>
                  <td>
                    <button onClick={() => handleEdit(c)}>Editar</button>
                    <button onClick={() => handleDelete(c.id)} style={{ marginLeft: 8 }}>
                      Eliminar
                    </button>
                  </td>
                </tr>
              ))}
              {categorias.length === 0 && (
                <tr>
                  <td colSpan="5" style={{ textAlign: "center" }}>
                    No hay categorías
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </>
      )}

      {/* FORMULARIO OCULTO */}
      {showForm && (
        <div style={{ marginTop: "20px", border: "1px solid #ccc", padding: "15px" }}>
          <h3>{editId ? "Editar Categoría" : "Nueva Categoría"}</h3>

          <form onSubmit={handleSubmit}>
            <label>Sigla</label>
            <input
              type="text"
              value={sigla}
              onChange={(e) => setSigla(e.target.value)}
              required
              style={{ marginLeft: 8 }}
            />

            <br /><br />

            <label>Nombre</label>
            <input
              type="text"
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              required
              style={{ marginLeft: 8 }}
            />

            <br /><br />

            <label>Estado</label>
            <select value={estado} onChange={(e) => setEstado(e.target.value)} style={{ marginLeft: 8 }}>
              <option value="A">Activo</option>
              <option value="I">Inactivo</option>
            </select>

            <br /><br />

            <button type="submit">Guardar</button>
            <button type="button" onClick={() => setShowForm(false)} style={{ marginLeft: 8 }}>
              Cancelar
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
