import { Telegraf, Context, Markup } from 'telegraf';
import type { ICommand } from './ICommand';
import type { ILoggerService } from '../services/LoggerService';
import type { OAuthService } from '../services/OAuthService';

export class AuthCommand implements ICommand {
	constructor(
		private readonly logger: ILoggerService,
		private readonly oauth: OAuthService,
	) {}

	public name(): string {
		return 'auth';
	}

	public description(): string {
		return 'Authenticate with hh.ru';
	}

	public apply(bot: Telegraf<Context>): void {
		bot.command('auth', async (ctx) => {
			const userId = ctx.from?.id;
			const chatId = ctx.chat?.id;
			if (!userId || !chatId) {
				await ctx.reply('Cannot start auth: missing user/chat context');
				return;
			}
			const { url } = this.oauth.createAuthorizationRequest(userId, chatId);
			this.logger.info(`Sent hh.ru auth URL to user ${userId}`);
			await ctx.reply(`Authorize with hh.ru`,
        Markup.inlineKeyboard([
          Markup.button.url('🔑 Авторизоваться', url),
        ])
      );
		});
	}
}


