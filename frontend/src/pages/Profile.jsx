// src/pages/Profile.jsx
import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { updateUser } from "../api/userApi";

const Profile = () => {
  const { currentUser, refreshUser } = useAuth();
  const [form, setForm] = useState({ firstName: "", lastName: "" });
  const [msg, setMsg] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (currentUser) {
      setForm({
        firstName: currentUser.firstName || "",
        lastName: currentUser.lastName || "",
      });
    }
  }, [currentUser]);

  const handleChange = (e) =>
    setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await updateUser(currentUser.id, form);
      await refreshUser(currentUser.id);
      setMsg("Profil mis à jour avec succès");
    } catch (err) {
      setError(err.response?.data?.message || "Erreur lors de la mise à jour");
    }
  };

  if (!currentUser) return <p>Chargement…</p>;

  return (
    <div className="max-w-md mx-auto mt-12 p-6 border rounded shadow">
      <h2 className="text-2xl font-bold mb-4">Mon profil</h2>
      {msg && <p className="text-green-600 mb-2">{msg}</p>}
      {error && <p className="text-red-600 mb-2">{error}</p>}
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block mb-1">Prénom</label>
          <input
            name="firstName"
            className="w-full border px-3 py-2 rounded"
            value={form.firstName}
            onChange={handleChange}
            required
          />
        </div>
        <div>
          <label className="block mb-1">Nom</label>
          <input
            name="lastName"
            className="w-full border px-3 py-2 rounded"
            value={form.lastName}
            onChange={handleChange}
            required
          />
        </div>
        <button
          type="submit"
          className="w-full bg-[#15803d] hover:bg-[#136031] text-white font-semibold py-2 rounded"
        >
          Enregistrer
        </button>
      </form>
      <div className="mt-4 pt-4 border-t border-gray-200">
        <Link
          to="/"
          className="block w-full text-center border border-[#15803d] text-[#15803d] hover:bg-[#f0fdf4] font-semibold py-2 rounded transition-colors"
        >
          Voir les équipements
        </Link>
      </div>
    </div>
  );
};

export default Profile;
