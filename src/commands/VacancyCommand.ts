import { Telegraf, Context, Markup } from 'telegraf';
import type { ICommand } from './ICommand';
import type { ILoggerService } from '../services/LoggerService';
import type { OAuthService } from '../services/OAuthService';
import type { VacancyService, VacancyFilters, VacancySearchResult } from '../services/VacancyService';
import type { ResumesCommand } from './ResumesCommand';

export class VacancyCommand implements ICommand {
	private waitingForSearch: Set<number> = new Set();
	private waitingForRegion: Set<number> = new Set();
	private waitingForExcludedText: Set<number> = new Set()
	private searchQueries: Map<number, string> = new Map();
	private excludedText: Map<number, string> = new Map()

	constructor(
		private readonly logger: ILoggerService,
		private readonly oauth: OAuthService,
		private readonly vacancyService: VacancyService,
		private readonly resumesCommand: ResumesCommand,
	) {}

	public name(): string {
		return 'search';
	}

	public description(): string {
		return 'Search and apply to vacancies';
	}

	public apply(bot: Telegraf<Context>): void {
		bot.action(/^applyToAll:(.+):(.+)$/, async (ctx) => {
			const match = ctx.match as RegExpMatchArray;
			const searchText = match[1];
			const regionId = match[2];
			const userId = ctx.from?.id;
			if (!userId || !searchText || !regionId) {
				await ctx.answerCbQuery('Cannot determine user or search criteria');
				return;
			}

			const token = this.oauth.getAccessToken(userId);
			if (!token) {
				await ctx.answerCbQuery('You need to authenticate first. Use /auth');
				return;
			}

			const selectedResume = this.resumesCommand.getSelectedResume(userId);
			if (!selectedResume) {
				await ctx.answerCbQuery('Please select a resume first using /resumes');
				return;
			}

			await ctx.answerCbQuery('🚀 Starting bulk application...');

			let appliedCount = 0;
			let failedCount = 0;
			let totalProcessed = 0;
			let currentPage = 0;
			let hasMorePages = true;

			// Recursively apply to all pages
			while (hasMorePages) {

				const result = await this.fetchVacancies(userId, searchText, regionId, currentPage);

				if (result.items.length === 0) {
					hasMorePages = false;
					break;
				}

				// Apply to all vacancies on current page
				const applyResults = await Promise.allSettled(
					result.items.map(
						(vacancy) => {
							return this.vacancyService.applyToVacancy(vacancy.id, selectedResume, token);
						}
					)
				)

				// Count results from current page
				for (let applyResult of applyResults) {
					if (applyResult.status === 'fulfilled' && applyResult.value === true) {
						appliedCount++;
					} else {
						failedCount++;
					}
				}

				totalProcessed += result.items.length;
				currentPage++;

				// Check if we've reached the last page
				if (currentPage >= result.pages) {
					hasMorePages = false;
				}
			}

      await ctx.reply(
        `✅ Applied: ${appliedCount}\n` +
        `❌ Failed: ${failedCount}\n` +
        `📝 Processed: ${totalProcessed}`
      );

			// Map region IDs to names
			const regionNames: { [key: string]: string } = {
				'1': 'Moscow',
				'2': 'St. Petersburg',
				'all': 'All Russia'
			};

			const regionName = regionNames[regionId] || 'Unknown';

			await ctx.reply(
				`📊 Bulk application completed!\n\n` +
				`🔍 Search: "${searchText}" in ${regionName}\n` +
				`✅ Successfully applied: ${appliedCount}\n` +
				`❌ Failed applications: ${failedCount}\n` +
				`📝 Total processed: ${totalProcessed}\n` +
				`📄 Pages processed: ${currentPage}`
			);

			this.logger.info(`User ${userId} bulk applied to ${appliedCount}/${totalProcessed} vacancies with resume ${selectedResume} in ${regionName} across ${currentPage} pages`);
		});

		bot.command('search', async (ctx) => {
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

			const selectedResume = this.resumesCommand.getSelectedResume(userId);
			if (!selectedResume) {
				await ctx.reply('Please select a resume first using /resumes');
				return;
			}


			this.waitingForSearch.add(userId);
			this.waitingForRegion.add(userId);

			await ctx.reply(
				'🔍 *Job Search*\n\n' +
				'Please enter the job title or keywords you want to search for:\n\n' +
				'*Examples:*\n' +
				'• JavaScript developer\n' +
				'• Python backend\n' +
				'• Frontend React\n' +
				'• Data scientist\n\n' +
				'Just type your search query and send it!',
				{ parse_mode: 'Markdown' }
			);
		});

		// Handle text messages when waiting for search query
		bot.on('message', async (ctx) => {
			const userId = ctx.from?.id;
			if (!userId) {
				return;
			}

			// Handle job title input
			if (this.waitingForSearch.has(userId)) {
				const searchText = ctx.message && 'text' in ctx.message ? ctx.message.text.trim() : '';
				if (!searchText) {
					await ctx.reply('Please enter a valid job title.');
					return;
				}
				this.searchQueries.set(userId, searchText);

				this.waitingForExcludedText.add(userId)
				this.waitingForSearch.delete(userId);

				const excludedButtons = Markup.inlineKeyboard([
					[Markup.button.callback('Skip', 'skipExcluded')],
				]);

				await ctx.reply(
					`🔍 *Job Search: "${this.searchQueries.get(userId)}"*\n\n` +
					`enter exluded text (optional)`,
					{
						parse_mode: 'Markdown',
						reply_markup: excludedButtons.reply_markup
					}
				)
				return
			}

			if(this.waitingForExcludedText.has(userId)) {
				const excluded = ctx.message && 'text' in ctx.message ? ctx.message.text : ''
				if(excluded) {
					this.excludedText.set(userId, excluded)
				}
				await this.showRegionSelection(ctx, userId)
				this.waitingForExcludedText.delete(userId)
			}
		});

		bot.action('skipExcluded', async (ctx) => {
			const userId = ctx.from?.id;
			if (!userId) return;

			this.excludedText.set(userId, ''); // nothing excluded
			this.waitingForExcludedText.delete(userId);

			await ctx.reply('⏭ Skipped excluded text');
			await this.showRegionSelection(ctx, userId)
		});

		// Handle region selection buttons
		bot.action(/^region_(.+)$/, async (ctx) => {
			const match = ctx.match as RegExpMatchArray;
			const regionId = match[1];
			const userId = ctx.from?.id;
			if (!userId || !this.waitingForRegion.has(userId) || !regionId) {
				await ctx.answerCbQuery('Invalid region selection');
				return;
			}

			const searchText = this.searchQueries.get(userId);
			if (!searchText) {
				await ctx.answerCbQuery('Search query not found');
				return;
			}

			this.waitingForRegion.delete(userId);
			this.searchQueries.delete(userId);

			const token = this.oauth.getAccessToken(userId);
			if (!token) {
				await ctx.reply('Authentication expired. Please use /auth again.');
				return;
			}

			// Map region IDs to names
			const regionNames: { [key: string]: string } = {
				'1': 'Moscow',
				'2': 'St. Petersburg',
				'all': 'Worldwide'
			};

			const regionName = regionNames[regionId] || 'Unknown';

			await ctx.answerCbQuery(`Searching in ${regionName}...`);
			await ctx.reply('🔍 Searching for vacancies...');

			const result = await this.fetchVacancies(userId, searchText, regionId);

			if (result.found === 0) {
				await ctx.reply('No vacancies found for your search criteria.');
				return;
			}

			// Show only quantity with apply all button
			const applyAllButton = Markup.inlineKeyboard([
				[Markup.button.callback(`📝 Apply to all ${result.found} vacancies`, `applyToAll:${searchText}:${regionId}`)],
				[Markup.button.callback('🔍 Search again', 'search_again')]
			]);

			await ctx.reply(
				`🔍 Search results for "${searchText}" in ${regionName}:\n\n` +
				`📊 Found: ${result.found} vacancies\n` +
				`📄 Pages: ${result.pages}\n` +
				`📍 Area: ${regionName}\n\n` +
				`Click the button below to apply to all found vacancies with your selected resume.`,
				applyAllButton
			);
		});

		// Handle cancel search
		bot.action('cancel_search', async (ctx) => {
			const userId = ctx.from?.id;
			if (!userId) {
				await ctx.answerCbQuery('Cannot determine user');
				return;
			}

			this.waitingForSearch.delete(userId);
			this.waitingForRegion.delete(userId);
			this.searchQueries.delete(userId);

			await ctx.answerCbQuery('Search cancelled');
			await ctx.reply('Search cancelled. Use /search to start a new search.');
		});

		// Handle search again button
		bot.action('search_again', async (ctx) => {
			const userId = ctx.from?.id;
			if (!userId) {
				await ctx.answerCbQuery('Cannot determine user.');
				return;
			}

			await ctx.answerCbQuery();
			this.waitingForSearch.add(userId);

			await ctx.reply(
				'🔍 *New Job Search*\n\n' +
				'Please enter the job title or keywords you want to search for:',
				{ parse_mode: 'Markdown' }
			);
		});

		// Command to set search filters
		bot.command('filters', async (ctx) => {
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

			await ctx.reply(
				'🔧 Search Filters:\n\n' +
				'Usage: /search [keywords]\n\n' +
				'Example: /search JavaScript developer\n\n' +
				'Current filters:\n' +
				'• Area: Moscow\n' +
				'• Results per page: 10\n' +
				'• Order by: publication time\n\n' +
				'To customize filters, modify the VacancyCommand code.'
			);
		});
	}


	private async showRegionSelection(ctx: Context, userId:number): Promise<void> {
		await ctx.reply('Please use the buttons to select a region.');
			const regionButtons = Markup.inlineKeyboard([
				[Markup.button.callback('🏙️ Moscow', 'region_1')],
				[Markup.button.callback('🏙️ St. Petersburg', 'region_2')],
				[Markup.button.callback('🌍 Worldwide', 'region_all')],
				[Markup.button.callback('❌ Cancel', 'cancel_search')]
			]);

		await ctx.reply(
			`🔍 *Job Search: "${this.searchQueries.get(userId)}"*\n\n` +
			`📍 Please select the region:\n\n` +
			`• Moscow - Most job opportunities\n` +
			`• St. Petersburg - Second largest market\n` +
			`• Worldwide - Search everywhere`,
			{ parse_mode: 'Markdown', ...regionButtons }
		);
	}

	private async fetchVacancies(...args: any[]): Promise<VacancySearchResult> {
			const [userId, searchText, regionId, page] = args;

			const filters: VacancyFilters = {
				text: searchText,
				area: regionId === 'all' ? undefined : regionId,
				per_page: 100,
				page: page || 0,
				order_by: 'publication_time',
				excluded_text: this.excludedText.get(userId) || '',
			};

			const result = await this.vacancyService.searchVacancies(filters);
			return result
	}
}
