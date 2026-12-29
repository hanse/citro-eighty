import { config } from '@devmoods/config';
import { getLogger } from '@devmoods/express-extras';
import { createFetch, HttpError } from '@devmoods/fetch';

const logger = getLogger();

/**
 * Logs the body only for errors. Other answers have the VIN and location of the
 * car, access tokens and link tokens.
 */
function logResponse(
  message: string,
  response: Response & { jsonData?: unknown },
) {
  logger.info(message, {
    code: response.status,
    ...(!response.ok && { data: response.jsonData }),
  });
}

interface EnodeOptions {
  clientId: string;
  clientSecret: string;
  apiUrl: string;
  oauthUrl: string;
}

export class Enode {
  #clientId: string;
  #clientSecret: string;

  fetch: ReturnType<typeof createFetch>;
  fetchOauth: ReturnType<typeof createFetch>;

  accessToken: string | null;
  accessTokenExpiresAt: Date | null;

  constructor({ clientId, clientSecret, apiUrl, oauthUrl }: EnodeOptions) {
    this.#clientId = clientId;
    this.#clientSecret = clientSecret;
    this.fetch = createFetch({
      getRootUrl: () => apiUrl,
    });

    this.fetch.intercept({
      response: (response) => logResponse('enode api response', response),
    });

    this.fetchOauth = createFetch({
      getRootUrl: () => oauthUrl,
    });

    this.fetchOauth.intercept({
      response: (response) => logResponse('enode oauth response', response),
    });

    this.accessToken = null;
    this.accessTokenExpiresAt = null;
  }

  async getAccessToken() {
    if (
      this.accessToken &&
      this.accessTokenExpiresAt &&
      this.accessTokenExpiresAt > new Date(Date.now() + 15 * 60 * 1000)
    ) {
      return this.accessToken;
    }

    const credentials = btoa(`${this.#clientId}:${this.#clientSecret}`);

    const data = new FormData();
    data.append('grant_type', 'client_credentials');

    const response = await this.fetchOauth<{
      access_token: string;
      expires_in: number;
    }>('/oauth2/token', {
      method: 'POST',
      body: data,
      headers: {
        Authorization: `Basic ${credentials}`,
      },
    });

    const { access_token: accessToken, expires_in: expiresIn } =
      response.jsonData!;

    this.accessToken = accessToken;
    this.accessTokenExpiresAt = new Date(Date.now() + expiresIn * 1000);

    return this.accessToken;
  }

  vehicles = new Vehicles(this);
  users = new Users(this);
}

class Vehicles {
  constructor(private readonly enode: Enode) {}

  async listByUser(userId: string) {
    const accessToken = await this.enode.getAccessToken();

    const response = await this.enode.fetch<PaginatedResponse<VehicleRecord>>(
      `/users/${userId}/vehicles`,
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      },
    );

    return response.jsonData!;
  }

  async get(vehicleId: string) {
    const accessToken = await this.enode.getAccessToken();

    const response = await this.enode.fetch<VehicleRecord>(
      `/vehicles/${vehicleId}`,
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      },
    );

    return response.jsonData!;
  }

  async charge(vehicleId: string, payload: { action: 'START' | 'STOP' }) {
    const accessToken = await this.enode.getAccessToken();

    const response = await this.enode.fetch<VehicleActionResponse>(
      `/vehicles/${vehicleId}/charging`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify(payload),
      },
    );

    return response.jsonData!;
  }

  async getAction(actionId: string) {
    const accessToken = await this.enode.getAccessToken();

    const response = await this.enode.fetch<VehicleActionResponse>(
      `/vehicles/actions/${actionId}`,
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      },
    );

    return response.jsonData!;
  }
}

interface UsersLinkResponse {
  linkUrl: string;
  linkToken: string;
}

class Users {
  constructor(private readonly enode: Enode) {}

  async link(
    userId: string,
    {
      redirectUri = config.ENODE_LINK_REDIRECT_URI,
    }: { redirectUri?: string } = {},
  ) {
    const accessToken = await this.enode.getAccessToken();

    try {
      const response = await this.enode.fetch<UsersLinkResponse>(
        `/users/${userId}/link`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${accessToken}`,
          },
          body: JSON.stringify({
            vendorType: 'vehicle',
            scopes: [
              'vehicle:read:data',
              'vehicle:read:location',
              'vehicle:control:charging',
            ],
            language: 'en-US',
            redirectUri,
          }),
        },
      );

      return response.jsonData!;
    } catch (error) {
      logger.warn('link failed', {
        data: error instanceof HttpError ? error.response.jsonData : undefined,
      });
      throw error;
    }
  }
}

export interface VehicleRecord {
  id: string;
  userId: string;
  vendor: string;
  isReachable: boolean | null;
  lastSeen: string;
  information: {
    displayName: string;
    vin: string;
    brand: string;
    model: string;
    year: number;
  };
  chargeState: {
    chargeRate: number | null;
    isFullyCharged: boolean;
    isCharging: boolean;
    batteryLevel: number | null;
    batteryCapacity: 60;
    lastUpdated: string;
    powerDeliveryState: string;
  };
  odometer: {
    distance?: number;
    lastUpdated?: string;
  };
  smartChargingPolicy: Record<string, unknown>;
  location: Record<string, unknown>;
}

export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    after: string | null;
    before: string | null;
  };
}

export interface VehicleActionResponse {
  id: string;
  userId: string;
  state: 'PENDING' | 'CONFIRMED' | 'FAILED' | 'CANCELLED';
  completedAt: string | null;
  createdAt: string;
  updatedAt: string;
  failureReason: string | null;
}
