import { Telegraf, Context, Markup } from 'telegraf';
import { ICommand } from './ICommand';
import { ILoggerService } from '../services/LoggerService';

export class HelpCommand implements ICommand {
	constructor(private readonly logger: ILoggerService) {}

	public name(): string {
		return 'help';
	}

	public description(): string {
		return 'Show help information';
	}

	public apply(bot: Telegraf<Context>): void {
		bot.help(async (ctx) => {
			this.logger.info(`Received /help from @${ctx.from?.username ?? 'unknown'}`);

			const menuText = `🤖 *HH.ru Job Bot - Command Menu*\n\n` +
				`📋 *Available Commands:*\n\n` +
				`🔐 */auth* - Authenticate with HH.ru\n` +
				`📄 */resumes* - List your resumes and select one\n` +
				`🔍 */search* - Search for vacancies (interactive)\n` +
				`⚙️ */filters* - Show search filter information\n` +
				`❓ */help* - Show this command menu\n` +
				`🚀 */start* - Start the bot\n\n` +
				`📝 *How to use:*\n` +
				`1. Use /auth to authenticate with HH.ru\n` +
				`2. Use /resumes to select your resume\n` +
				`3. Use /search to find and apply to jobs\n\n` +
				`💡 *How to search:*\n` +
				`1. Use /search command\n` +
				`2. Enter job title when asked\n` +
				`3. Apply to found vacancies`;

			const menuButtons = Markup.inlineKeyboard([
				[Markup.button.callback('🔐 Authenticate', 'cmd_auth')],
				[Markup.button.callback('📄 My Resumes', 'cmd_resumes')],
				[Markup.button.callback('🔍 Search Jobs', 'cmd_search')],
				[Markup.button.callback('⚙️ Filters Info', 'cmd_filters')]
			]);

			await ctx.reply(menuText, {
				parse_mode: 'Markdown',
				...menuButtons
			});
		});

		// Handle menu button clicks
		bot.action('cmd_auth', async (ctx) => {
			await ctx.answerCbQuery();
			await ctx.reply('🔐 *Authentication*\n\nUse /auth to authenticate with HH.ru and get access to your account.', { parse_mode: 'Markdown' });
		});

		bot.action('cmd_resumes', async (ctx) => {
			await ctx.answerCbQuery();
			await ctx.reply('📄 *Resumes*\n\nUse /resumes to see your HH.ru resumes and select one for job applications.', { parse_mode: 'Markdown' });
		});

		bot.action('cmd_search', async (ctx) => {
			await ctx.answerCbQuery();
			await ctx.reply('🔍 *Job Search*\n\n1. Use /search command\n2. Enter job title when asked\n3. Apply to found vacancies\n\nExample: "JavaScript developer"', { parse_mode: 'Markdown' });
		});

		bot.action('cmd_filters', async (ctx) => {
			await ctx.answerCbQuery();
			await ctx.reply('⚙️ *Search Filters*\n\nCurrent filters:\n• Area: Moscow\n• Results: 10 per page\n• Order: by publication time\n\nUse /filters for more details.', { parse_mode: 'Markdown' });
		});
	}
}


