/**
 * Role-based access and country-level data separation.
 * - Super Admin (level 1): all countries, all data.
 * - Country Admin (level 2): own country only (assigned_country).
 * - China Stock Uploader (role 6): China Stock data only; no Rwanda stock, sales, or profit.
 */

export const ROLE_IDS = {
  SUPER_ADMIN: 1,
  COUNTRY_ADMIN: 2,
  MANAGER: 3,
  CHINA_STOCK_UPLOADER: 6,
};

/** Vehicle location enum values (must match DB). */
export const VEHICLE_LOCATIONS = ['Rwanda Stock', 'China Stock', 'In Transit'];

/**
 * Map assigned_country to allowed vehicle current_location values.
 * Country Admin sees own country stock + In Transit for logistics.
 */
function countryToLocations(assignedCountry) {
  const c = (assignedCountry || '').trim().toLowerCase();
  if (c === 'rwanda') return ['Rwanda Stock', 'In Transit'];
  if (c === 'china') return ['China Stock', 'In Transit'];
  return [assignedCountry];
}

/**
 * Get data scope for a user (role_id, assigned_country).
 * @param {{ role_id: number, assigned_country: string }} user
 * @returns {{
 *   canAccessAllCountries: boolean,
 *   allowedLocations: string[] | null,
 *   chinaStockOnly: boolean,
 *   canAccessSales: boolean,
 *   canAccessProfit: boolean,
 *   allowedCountries: string[] | null
 * }}
 */
export function getDataScope(user) {
  if (!user) {
    return {
      canAccessAllCountries: false,
      allowedLocations: [],
      chinaStockOnly: false,
      canAccessSales: false,
      canAccessProfit: false,
      allowedCountries: [],
    };
  }

  const roleId = user.role_id;
  const country = user.assigned_country;

  if (roleId === ROLE_IDS.SUPER_ADMIN) {
    return {
      canAccessAllCountries: true,
      allowedLocations: null,
      chinaStockOnly: false,
      canAccessSales: true,
      canAccessProfit: true,
      allowedCountries: null,
    };
  }

  if (roleId === ROLE_IDS.CHINA_STOCK_UPLOADER) {
    return {
      canAccessAllCountries: false,
      allowedLocations: ['China Stock'],
      chinaStockOnly: true,
      canAccessSales: false,
      canAccessProfit: false,
      allowedCountries: ['China'],
    };
  }

  if (roleId === ROLE_IDS.COUNTRY_ADMIN) {
    const locations = countryToLocations(country);
    return {
      canAccessAllCountries: false,
      allowedLocations: locations,
      chinaStockOnly: false,
      canAccessSales: true,
      canAccessProfit: true,
      allowedCountries: country ? [country] : [],
    };
  }

  if (roleId === ROLE_IDS.MANAGER) {
    const locations = countryToLocations(country);
    return {
      canAccessAllCountries: false,
      allowedLocations: locations,
      chinaStockOnly: false,
      canAccessSales: true,
      canAccessProfit: true,
      allowedCountries: country ? [country] : [],
    };
  }

  // HR, Inventory, Sales Agent, Other: default to own country scope
  const locations = countryToLocations(country);
  return {
    canAccessAllCountries: false,
    allowedLocations: locations,
    chinaStockOnly: false,
    canAccessSales: roleId === 7,
    canAccessProfit: false,
    allowedCountries: country ? [country] : [],
  };
}

/**
 * Check if user can access vehicles at this location.
 */
export function canAccessVehicleLocation(user, currentLocation) {
  const scope = getDataScope(user);
  if (scope.canAccessAllCountries || scope.allowedLocations === null) return true;
  return scope.allowedLocations.includes(currentLocation);
}

/**
 * Check if user can access sales data.
 */
export function canAccessSales(user) {
  return getDataScope(user).canAccessSales;
}

/**
 * Check if user can access profit/analytics data.
 */
export function canAccessProfit(user) {
  return getDataScope(user).canAccessProfit;
}
