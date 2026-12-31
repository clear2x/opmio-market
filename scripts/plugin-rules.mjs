// Shared rules for market plugins. The app supports API 1 through 3, six
// permissions and five store categories; the market describes the same facts
// in two files per plugin:
//   plugins/<id>/manifest.json — what the app reads and enforces.
//   plugins/<id>/market.json   — the store card (name, category, icon, colour)
//                                and the human-readable permission reasons.

export const API_MIN = 1;
export const API_MAX = 4;
export const PLUGIN_CATEGORIES = { 着色: 'color', 分析: 'analyze', 导出: 'export', 图标: 'icon', 演示: 'demo' };
export const PLUGIN_CATEGORY_KEYS = Object.fromEntries(Object.entries(PLUGIN_CATEGORIES).map(([name, key]) => [key, name]));
export const PLUGIN_PERMISSIONS = [
  'read_diagram',
  'place_nodes',
  'add_nodes',
  'add_edges',
  'set_text',
  'read_selection',
  'delete_elements',
  'style_elements',
  'viewport_control',
  'read_mindmap',
  'write_mindmap',
  'read_markdown',
  'write_markdown',
  'clipboard',
  'storage',
  'ui_control',
  'read_files',
  'write_files',
  'network'
];
export const API2_PERMISSIONS = new Set(['add_nodes', 'add_edges', 'set_text', 'read_selection']);
export const API3_PERMISSIONS = new Set([
  'delete_elements',
  'style_elements',
  'viewport_control',
  'read_mindmap',
  'write_mindmap',
  'read_markdown',
  'write_markdown',
  'clipboard',
  'storage',
  'ui_control'
]);
export const API4_PERMISSIONS = new Set(['read_files', 'write_files', 'network']);
export const CONTRIBUTES_KEYS = ['themes', 'fonts', 'locales', 'shapes', 'commands', 'panels', 'widgets', 'demos', 'snippets'];

const SLUG = /^[a-z0-9][a-z0-9._-]*$/;
const SEMVER = /^\d+\.\d+\.\d+$/;

/** Checks one plugin's manifest + market card; returns a list of problems (empty is valid). */
export function checkPlugin(id, manifest, market) {
  const errors = [];
  if (!manifest || typeof manifest !== 'object' || Array.isArray(manifest)) return ['manifest.json is not an object'];
  if (market && (typeof market !== 'object' || Array.isArray(market))) return ['market.json is not an object'];

  if (manifest.name !== id) errors.push(`manifest.name must be the folder name "${id}"`);
  if (typeof manifest.version !== 'string' || !SEMVER.test(manifest.version)) errors.push('manifest.version must be x.y.z');
  if (!Number.isInteger(manifest.api) || manifest.api < API_MIN || manifest.api > API_MAX) {
    errors.push(`manifest.api must be an integer in ${API_MIN}..${API_MAX}`);
  }
  if (typeof manifest.description !== 'string' || !manifest.description.trim()) errors.push('manifest.description is missing');
  if (manifest.icon !== undefined && (typeof manifest.icon !== 'string' || !manifest.icon.trim())) {
    errors.push('manifest.icon must be a non-empty string when present');
  }
  if (manifest.color !== undefined && (typeof manifest.color !== 'string' || !/^#[0-9a-fA-F]{6}$/.test(manifest.color))) {
    errors.push('manifest.color must be #rrggbb when present');
  }
  const api = Number.isInteger(manifest.api) ? manifest.api : 1;
  if (!Array.isArray(manifest.permissions)) {
    errors.push('manifest.permissions must be an array');
  } else {
    const seen = new Set();
    for (const permission of manifest.permissions) {
      if (!PLUGIN_PERMISSIONS.includes(permission)) errors.push(`manifest.permissions has unknown permission ${JSON.stringify(permission)}`);
      if (seen.has(permission)) errors.push(`manifest.permissions repeats ${permission}`);
      seen.add(permission);
      if (api < 2 && API2_PERMISSIONS.has(permission)) errors.push(`manifest.permissions uses ${permission}, which needs API 2`);
      if (api < 3 && API3_PERMISSIONS.has(permission)) errors.push(`manifest.permissions uses ${permission}, which needs API 3`);
      if (api < 4 && API4_PERMISSIONS.has(permission)) errors.push(`manifest.permissions uses ${permission}, which needs API 4`);
    }
  }
  if (manifest.contributes !== undefined) {
    const contributes = manifest.contributes;
    if (!contributes || typeof contributes !== 'object' || Array.isArray(contributes)) {
      errors.push('manifest.contributes must be an object');
    } else {
      for (const key of Object.keys(contributes)) {
        if (!CONTRIBUTES_KEYS.includes(key)) errors.push(`manifest.contributes has unknown key "${key}"`);
      }
      for (const key of ['themes', 'fonts', 'locales', 'shapes', 'snippets']) {
        if (contributes[key] !== undefined && (!Array.isArray(contributes[key]) || contributes[key].some((value) => typeof value !== 'string' || !value.trim()))) {
          errors.push(`manifest.contributes.${key} must be an array of non-empty strings`);
        }
      }
      if (contributes.commands !== undefined) {
        if (!Array.isArray(contributes.commands)) errors.push('manifest.contributes.commands must be an array');
        else {
          const ids = new Set();
          for (const command of contributes.commands) {
            if (!command || typeof command !== 'object') { errors.push('a contributed command is not an object'); continue; }
            if (typeof command.id !== 'string' || !SLUG.test(command.id)) errors.push(`command id ${JSON.stringify(command.id)} is not a safe id`);
            if (ids.has(command.id)) errors.push(`duplicate command id ${command.id}`);
            ids.add(command.id);
            if (typeof command.title !== 'string' || !command.title.trim()) errors.push(`command ${command.id} has no title`);
            if (command.permissions !== undefined && (!Array.isArray(command.permissions) || command.permissions.some((p) => !PLUGIN_PERMISSIONS.includes(p)))) {
              errors.push(`command ${command.id} has invalid permissions`);
            }
          }
        }
      }
      if (contributes.panels !== undefined) {
        if (!Array.isArray(contributes.panels)) errors.push('manifest.contributes.panels must be an array');
        else {
          for (const panel of contributes.panels) {
            if (!panel || typeof panel !== 'object') { errors.push('a contributed panel is not an object'); continue; }
            if (typeof panel.id !== 'string' || !SLUG.test(panel.id)) errors.push(`panel id ${JSON.stringify(panel.id)} is not a safe id`);
            if (typeof panel.title !== 'string' || !panel.title.trim()) errors.push(`panel ${panel.id} has no title`);
            if (panel.location !== undefined && !['sidebar', 'bottom', 'overlay'].includes(panel.location)) errors.push(`panel ${panel.id} has unknown location ${JSON.stringify(panel.location)}`);
          }
        }
      }
    }
  }

  if (market) {
    for (const key of ['name', 'author', 'category', 'categoryKey', 'icon', 'color', 'license', 'description']) {
      if (typeof market[key] !== 'string' || !market[key].trim()) errors.push(`market.${key} is missing`);
    }
    if (typeof market.category === 'string' && !(market.category in PLUGIN_CATEGORIES)) {
      errors.push(`market.category must be one of ${Object.keys(PLUGIN_CATEGORIES).join(', ')}`);
    }
    if (typeof market.categoryKey === 'string' && !(market.categoryKey in PLUGIN_CATEGORY_KEYS)) {
      errors.push(`market.categoryKey is unknown`);
    }
    if (PLUGIN_CATEGORIES[market.category] && market.categoryKey !== PLUGIN_CATEGORIES[market.category]) {
      errors.push(`market.categoryKey must be "${PLUGIN_CATEGORIES[market.category]}" for category ${market.category}`);
    }
    if (typeof market.color === 'string' && !/^#[0-9a-f]{6}$/.test(market.color)) errors.push('market.color must be lowercase #rrggbb');
    if (!Array.isArray(market.permissions)) {
      errors.push('market.permissions must be an array');
    } else {
      const keys = market.permissions.map((permission) => permission && permission.key);
      if (new Set(keys).size !== keys.length) errors.push('market.permissions repeats a key');
      for (const permission of market.permissions) {
        if (!permission || typeof permission.title !== 'string' || !permission.title.trim() || typeof permission.detail !== 'string') {
          errors.push(`market.permissions entry ${JSON.stringify(permission?.key)} needs a title and detail`);
        }
      }
      const manifestKeys = Array.isArray(manifest.permissions) ? manifest.permissions : [];
      if (keys.length !== manifestKeys.length || keys.some((key) => !manifestKeys.includes(key))) {
        errors.push(`market.permissions keys must match manifest.permissions (${manifestKeys.join(', ')})`);
      }
    }
  }
  return errors;
}
