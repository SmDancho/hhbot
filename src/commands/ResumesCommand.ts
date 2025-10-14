import { Telegraf, Context, Markup } from 'telegraf';
import type { ICommand } from './ICommand';
import type { ILoggerService } from '../services/LoggerService';
import type { OAuthService } from '../services/OAuthService';
import type { HhApiService } from '../services/HhApiService';

export class ResumesCommand implements ICommand {
	constructor(
		private readonly logger: ILoggerService,
		private readonly oauth: OAuthService,
		private readonly hh: HhApiService,
		private resumeMap:Map<number,string> = new Map()
	) {}

	public name(): string {
		return 'resumes';
	}

	public description(): string {
		return 'List your HH.ru resumes';
	}

	public apply(bot: Telegraf<Context>): void {
		bot.action(/^selectResume:(.+)$/, async (ctx) => {
			const match = ctx.match as RegExpMatchArray;
			const resumeId = match[1];
			const userId = ctx.from?.id;
			if (!userId || !resumeId) {
				await ctx.answerCbQuery('Cannot determine user or resume');
				return;
			}
			this.resumeMap.set(userId, resumeId)

			// Save selected resume (you can extend this to store the selected one)
			// For now, just confirm selection
			await ctx.answerCbQuery(`Selected resume: ${resumeId}`);
			this.logger.info(`User ${userId} selected resume ${resumeId}`);
		});

		bot.command('resumes', async (ctx) => {
			const userId = ctx.from?.id;
			if (!userId) {
				await ctx.reply('Cannot determine user.');
				return;
			}
			const token = this.oauth.getAccessToken(userId);
			if (!token) {
				await ctx.reply('You need to authenticate first. Use /auth');
				return;
			}
			const resumes = await this.hh.fetchMyResumes(token);
			if (resumes.length === 0) {
				await ctx.reply('No resumes found.');
				return;
			}

			// Create buttons with resume IDs in callback data
			const buttons = resumes.map((r) => [
				Markup.button.callback(r.title, `selectResume:${r.id}`)
			]);
			await ctx.reply('Your resumes:', Markup.inlineKeyboard(buttons));
		});
	}

	public getSelectedResume(userId: number): string | undefined {
		return this.resumeMap.get(userId) || 'Resume not chosen';;
	}
}


