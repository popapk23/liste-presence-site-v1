import React, { useState } from 'react';

/**
 * Composant Formulaire d'Utilisateur
 * Permet l'ajout individuel (username/password/role) et l'importation
 * massive d'utilisateurs via fichier JSON ou CSV parsé côté client.
 */
const UserForm = ({ controller }) => {
  const { createUser, importUsers, loading } = controller || {};
  const [formData, setFormData] = useState({ username: '', password: '', role: 'eleve' });
  const [importFile, setImportFile] = useState(null);
  const [mode, setMode] = useState('single'); // 'single' ou 'bulk'
  const [status, setStatus] = useState(null); // { type: 'success'|'error', text }

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatus(null);
    try {
      await createUser(formData);
      setFormData({ username: '', password: '', role: 'eleve' });
      setStatus({ type: 'success', text: `Utilisateur ${formData.username} ajouté avec succès.` });
    } catch (err) {
      setStatus({ type: 'error', text: err.message });
    }
  };

  const handleFileChange = (e) => {
    setImportFile(e.target.files[0] || null);
    setStatus(null);
  };

  /**
   * Parse le fichier d'import en tableau [{ username, password, role }].
   * Accepte : JSON { users: [...] } ou tableau direct, CSV avec entêtes
   * username,password,role.
   */
  const parseImportFile = async (file) => {
    const text = await file.text();

    if (file.name.toLowerCase().endsWith('.json')) {
      const data = JSON.parse(text);
      const users = Array.isArray(data) ? data : data.users;
      if (!Array.isArray(users)) {
        throw new Error('Le JSON doit être un tableau d\'utilisateurs ou contenir une clé "users".');
      }
      return users;
    }

    const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
    if (lines.length < 2) {
      throw new Error('Le fichier CSV est vide ou ne contient pas de données.');
    }
    const headers = lines[0].split(',').map((h) => h.trim().toLowerCase());
    const idx = {
      username: headers.indexOf('username'),
      password: headers.indexOf('password'),
      role: headers.indexOf('role'),
    };
    if (idx.username === -1 || idx.password === -1 || idx.role === -1) {
      throw new Error('Le CSV doit contenir les colonnes "username", "password" et "role".');
    }
    return lines.slice(1).map((line) => {
      const cells = line.split(',').map((c) => c.trim());
      return {
        username: cells[idx.username],
        password: cells[idx.password],
        role: cells[idx.role],
      };
    });
  };

  const handleImport = async (e) => {
    e.preventDefault();
    if (!importFile) {
      setStatus({ type: 'error', text: 'Veuillez sélectionner un fichier.' });
      return;
    }
    setStatus(null);
    try {
      const users = await parseImportFile(importFile);
      const result = await importUsers(users);
      setImportFile(null);
      setStatus({
        type: 'success',
        text: result?.message || 'Importation réussie.',
      });
    } catch (err) {
      setStatus({
        type: 'error',
        text: err instanceof SyntaxError
          ? 'Fichier illisible : syntaxe JSON invalide.'
          : err.message,
      });
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-lg font-semibold text-gray-800">Ajouter un Utilisateur</h2>
        <div className="flex bg-gray-100 p-1 rounded-lg">
          <button
            type="button"
            onClick={() => setMode('single')}
            className={`px-3 py-1 text-xs font-medium rounded-md transition-all ${
              mode === 'single' ? 'bg-white shadow-sm text-indigo-600' : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            Individuel
          </button>
          <button
            type="button"
            onClick={() => setMode('bulk')}
            className={`px-3 py-1 text-xs font-medium rounded-md transition-all ${
              mode === 'bulk' ? 'bg-white shadow-sm text-indigo-600' : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            Importation Massive
          </button>
        </div>
      </div>

      {status && (
        <div
          className={`mb-4 p-3 text-sm rounded-lg border ${
            status.type === 'success'
              ? 'text-green-700 bg-green-50 border-green-200'
              : 'text-red-600 bg-red-50 border-red-200'
          }`}
        >
          {status.text}
        </div>
      )}

      {mode === 'single' ? (
        <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <input
            name="username"
            value={formData.username}
            onChange={handleInputChange}
            placeholder="Nom d'utilisateur"
            className="px-4 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
            required
          />
          <input
            name="password"
            type="password"
            value={formData.password}
            onChange={handleInputChange}
            placeholder="Mot de passe"
            className="px-4 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
            required
          />
          <select
            name="role"
            value={formData.role}
            onChange={handleInputChange}
            className="px-4 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
            required
          >
            <option value="eleve">Élève</option>
            <option value="delegue">Délégué</option>
          </select>
          <button
            type="submit"
            disabled={loading}
            className="bg-indigo-600 text-white py-2 rounded-lg text-sm font-medium hover:bg-indigo-700 transition-colors disabled:bg-indigo-300"
          >
            {loading ? 'Traitement...' : 'Ajouter l\'utilisateur'}
          </button>
        </form>
      ) : (
        <form
          onSubmit={handleImport}
          className="flex flex-col items-center justify-center border-2 border-dashed border-gray-300 rounded-xl p-8 text-center"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-12 w-12 text-gray-400 mb-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
          </svg>
          <p className="text-sm text-gray-600 mb-1">Importez un fichier JSON ou CSV contenant la liste des utilisateurs</p>
          <p className="text-xs text-gray-400 mb-4">Format attendu : identifiant (username), mot de passe (password) et rôle (eleve / delegue)</p>
          <input
            type="file"
            onChange={handleFileChange}
            className="hidden"
            id="user-import-file"
            accept=".csv,.json"
          />
          <label
            htmlFor="user-import-file"
            className="cursor-pointer bg-indigo-600 text-white px-6 py-2 rounded-lg text-sm font-medium hover:bg-indigo-700 transition-colors"
          >
            Sélectionner un fichier
          </label>
          {importFile && <p className="mt-4 text-xs text-indigo-600 font-medium">{importFile.name}</p>}
          <button
            type="submit"
            disabled={loading}
            className="mt-6 bg-indigo-600 text-white px-6 py-2 rounded-lg text-sm font-medium hover:bg-indigo-700 transition-colors disabled:bg-indigo-300"
          >
            {loading ? 'Importation en cours...' : 'Lancer l\'importation'}
          </button>
        </form>
      )}
    </div>
  );
};

export default UserForm;
