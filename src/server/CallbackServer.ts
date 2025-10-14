import http from 'http';
import { URL } from 'url';
import { Markup } from 'telegraf';
import type { ILoggerService } from '../services/LoggerService';
import type { OAuthService } from '../services/OAuthService';
import type { Telegraf, Context } from 'telegraf';
import { HhApiService } from '../services/HhApiService';

export class CallbackServer {
	private readonly server: http.Server;

	constructor(
		private readonly port: number,
		private readonly logger: ILoggerService,
		private readonly oauth: OAuthService,
		private readonly bot: Telegraf<Context>,
		private hh: HhApiService
	) {
		this.server = http.createServer(this.handleRequest.bind(this));
	}

	public start(): void {
		this.server.listen(this.port, () => this.logger.info(`Callback server listening on :${this.port}`));
	}

	private async handleRequest(req: http.IncomingMessage, res: http.ServerResponse): Promise<void> {
		try {
			if (!req.url) {
				res.statusCode = 400;
				res.end('Bad Request');
				return;
			}
			const url = new URL(req.url, `http://localhost:${this.port}`);
			// if (url.pathname !== '/') {
			// 	res.statusCode = 404;
			// 	res.end('Not Found');
			// 	return;
			// }
			const code = url.searchParams.get('code');
			const state = url.searchParams.get('state');
			if (!code || !state) {
				res.statusCode = 400;
				res.end('Missing code/state');
				return;
			}
			const info = await this.oauth.exchangeCode(state, code);
			if (!info) {
				res.statusCode = 500;
				res.end('Authentication failed');
				return;
			}

			await this.bot.telegram.sendMessage(info.chatId, 'Authorization successful!');

			// Get access token and fetch resumes
			const token = this.oauth.getAccessToken(info.userId);
			if (!token) {
				await this.bot.telegram.sendMessage(info.chatId, 'Failed to get access token');
				res.statusCode = 200;
				res.end('You can close this page and return to Telegram.');
				return;
			}

			const resumes = await this.hh.fetchMyResumes(token);
			if (resumes.length === 0) {
				await this.bot.telegram.sendMessage(info.chatId, 'No resumes found.');
			} else {
				// Create buttons with resume IDs in callback data
				const buttons = resumes.map((r) => [
					Markup.button.callback(r.title, `selectResume:${r.id}`)
				]);
				await this.bot.telegram.sendMessage(
					info.chatId,
					'Your resumes:',
					Markup.inlineKeyboard(buttons)
				);
			}

			res.statusCode = 200;
			res.end('You can close this page and return to Telegram.');
		} catch (error) {
			this.logger.error('Callback handling error', error);
			res.statusCode = 500;
			res.end('Server error');
		}
	}
}


