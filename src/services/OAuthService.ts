import crypto from 'crypto';
import axios from 'axios';
import type { ILoggerService } from './LoggerService';
import type { IConfigService } from '../config/ConfigService';

export interface OAuthState {
	userId: number;
	chatId: number;
	createdAt: number;
}

export interface TokenRecord {
	accessToken: string;
	refreshToken: string;
	expiresAt?: number; // epoch seconds
}

export class OAuthService {
	private readonly stateStore: Map<string, OAuthState> = new Map();
	private readonly tokenStore: Map<number, TokenRecord> = new Map();

	constructor(
		private readonly config: IConfigService,
		private readonly logger: ILoggerService,
	) {}

	public createAuthorizationRequest(userId: number, chatId: number): { url: string; state: string } {
		const state = crypto.randomBytes(16).toString('hex');
		this.stateStore.set(state, { userId, chatId, createdAt: Date.now() });

		const params = new URLSearchParams({
			response_type: 'code',
			client_id: this.config.getHhClientId(),
			redirect_uri: this.config.getHhRedirectUri(),
			state,
			scope: '',
		});
		const url = `https://hh.ru/oauth/authorize?${params.toString()}`;
		return { url, state };
	}

	public async exchangeCode(state: string, code: string): Promise<{ userId: number; chatId: number } | null> {
		const stored = this.stateStore.get(state);
		if (!stored) {
			this.logger.warn('Received unknown or expired OAuth state');
			return null;
		}
		this.stateStore.delete(state);

		try {
			const form = new URLSearchParams({
				grant_type: 'authorization_code',
				client_id: this.config.getHhClientId(),
				client_secret: this.config.getHhClientSecret(),
				code,
				redirect_uri: this.config.getHhRedirectUri(),
			}).toString();

			const response = await axios.post(
				'https://hh.ru/oauth/token',
				form,
				{
					headers: {
						'Content-Type': 'application/x-www-form-urlencoded',
						'Accept': 'application/json',
						'User-Agent': this.config.getHhUserAgent(),
					},
				}
			);

			const data = response.data as { access_token: string; refresh_token: string; expires_in: number };
			const record: TokenRecord = {
				accessToken: data.access_token,
				refreshToken: data.refresh_token,
				expiresAt: data.expires_in ? Math.floor(Date.now() / 1000) + data.expires_in : Math.floor(Date.now() / 1000),
			};

			this.tokenStore.set(stored.userId, record);
			this.logger.info(`Stored tokens for user ${stored.userId}`);

			return { userId: stored.userId, chatId: stored.chatId };
		} catch (error) {
			this.logger.error('Failed to exchange code for token', error);
			return null;
		}
	}

	public getAccessToken(userId: number): string | undefined {
		return this.tokenStore.get(userId)?.accessToken;
	}
}


