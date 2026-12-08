import type {
	IDataObject,
	IExecuteFunctions,
	IHttpRequestMethods,
	ILoadOptionsFunctions,
	INodeExecutionData,
	INodeListSearchResult,
	INodeProperties,
	INodeType,
	INodeTypeDescription,
	JsonObject,
} from 'n8n-workflow';
import { NodeApiError, NodeConnectionTypes, NodeOperationError } from 'n8n-workflow';

const BASE_URL = 'https://saybooked.com';

const show = (resource: string, operation: string[]) => ({
	show: { resource: [resource], operation },
});

const calendar = (
	resource: string,
	operation: string[],
	required: boolean,
	description: string,
): INodeProperties => ({
	displayName: 'Calendar',
	name: 'calendar',
	type: 'resourceLocator',
	default: { mode: 'list', value: '' },
	required,
	description,
	displayOptions: show(resource, operation),
	modes: [
		{
			displayName: 'From List',
			name: 'list',
			type: 'list',
			placeholder: 'Select a calendar...',
			typeOptions: {
				searchListMethod: 'getCalendars',
				searchable: true,
				searchFilterRequired: false,
			},
		},
		{
			displayName: 'By ID',
			name: 'id',
			type: 'string',
			placeholder: 'e.g. cal_a1b2c3 or grp_a1b2c3',
			validation: [
				{
					type: 'regex',
					properties: {
						regex: '^(cal|grp)_[A-Za-z0-9_-]+$',
						errorMessage:
							'A calendar ID starts with cal_, and a client with several calendars with grp_',
					},
				},
			],
		},
	],
});

const callId: INodeProperties = {
	displayName: 'Call ID',
	name: 'callId',
	type: 'string',
	default: '',
	description:
		'The voice platform ID of this phone call. Send it with every request of a call to see afterwards what the call really did, and to list callers who left without a booking.',
};

const staff: INodeProperties = {
	displayName: 'Staff',
	name: 'staff',
	type: 'string',
	default: '',
	placeholder: 'e.g. Dr. Lee',
	description:
		'The person the caller asked for, in their own words. Used when the calendar is a client with several calendars. Leave empty for whoever is free.',
};

const orAnyone: INodeProperties = {
	displayName: 'Or Anyone',
	name: 'orAnyone',
	type: 'boolean',
	default: false,
	description:
		'Whether someone else may take the appointment when the person named in Staff has no free time',
};

const service: INodeProperties = {
	displayName: 'Service',
	name: 'service',
	type: 'string',
	default: '',
	placeholder: 'e.g. Check-up',
	description:
		'One of the services set for the calendar. It sets the length of the appointment and its name.',
};

const properties: INodeProperties[] = [
	{
		displayName: 'Resource',
		name: 'resource',
		type: 'options',
		noDataExpression: true,
		options: [
			{ name: 'Availability', value: 'availability' },
			{ name: 'Booking', value: 'booking' },
			{ name: 'Calendar', value: 'calendar' },
			{ name: 'Call', value: 'call' },
			{ name: 'Connect Link', value: 'connectLink' },
		],
		default: 'booking',
	},

	// ------------------------------------------------------------ operations
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show: { resource: ['availability'] } },
		options: [
			{
				name: 'Get',
				value: 'get',
				action: 'Get free times',
				description:
					'Get free appointment times, each with its day and time in words the agent can say',
			},
		],
		default: 'get',
	},
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show: { resource: ['booking'] } },
		options: [
			{
				name: 'Cancel',
				value: 'cancel',
				action: 'Cancel a booking',
				description: 'Cancel a booking by confirmation code or by the caller phone number',
			},
			{
				name: 'Create',
				value: 'create',
				action: 'Create a booking',
				description:
					'Book an appointment from the day and time the caller said. The slot is checked again and the new event is read back from the calendar.',
			},
			{
				name: 'Find',
				value: 'find',
				action: 'Find bookings of a caller',
				description: 'Find the coming bookings of a caller by confirmation code or phone number',
			},
			{
				name: 'Get',
				value: 'get',
				action: 'Get a booking',
				description:
					'Get one booking by ID or confirmation code, checked against the calendar first',
			},
			{
				name: 'Get Many',
				value: 'getAll',
				action: 'Get many bookings',
				description: 'List bookings, such as the ones of tomorrow to send reminders',
			},
			{
				name: 'Reschedule',
				value: 'reschedule',
				action: 'Reschedule a booking',
				description: 'Move a booking to a new day and time, if that time is free',
			},
		],
		default: 'create',
	},
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show: { resource: ['calendar'] } },
		options: [
			{
				name: 'Get',
				value: 'get',
				action: 'Get a calendar',
				description: 'Get one connected calendar with its booking rules',
			},
			{
				name: 'Get Many',
				value: 'getAll',
				action: 'Get many calendars',
				description: 'List the connected calendars of your account',
			},
		],
		default: 'getAll',
	},
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show: { resource: ['call'] } },
		options: [
			{
				name: 'Get',
				value: 'get',
				action: 'Get what a call did',
				description:
					'Get what one phone call really did: whether a booking was made and read back from the calendar, and every failed attempt',
			},
			{
				name: 'Get Missed Bookings',
				value: 'getMissed',
				action: 'Get missed bookings',
				description:
					'List calls that wanted an appointment and ended without one, with the reason and the time asked for',
			},
		],
		default: 'get',
	},
	{
		displayName: 'Operation',
		name: 'operation',
		type: 'options',
		noDataExpression: true,
		displayOptions: { show: { resource: ['connectLink'] } },
		options: [
			{
				name: 'Create',
				value: 'create',
				action: 'Create a connect link',
				description:
					'Create a link that a client opens once to connect their Google or Outlook calendar',
			},
			{
				name: 'Get',
				value: 'get',
				action: 'Get a connect link',
				description: 'See whether a connect link was used, and the calendar it produced',
			},
		],
		default: 'create',
	},

	// ------------------------------------------------------------ availability
	calendar('availability', ['get'], true, 'The calendar to look for free times in'),
	{
		displayName: 'Options',
		name: 'options',
		type: 'collection',
		placeholder: 'Add option',
		default: {},
		displayOptions: show('availability', ['get']),
		options: [
			callId,
			{
				displayName: 'Day',
				name: 'day',
				type: 'string',
				default: '',
				placeholder: 'e.g. tomorrow, friday, 27 october',
				description:
					'The day the caller asked about, in their own words or as a date. Without it, the next free times.',
			},
			{
				displayName: 'Duration (Minutes)',
				name: 'durationMinutes',
				type: 'number',
				typeOptions: { minValue: 5 },
				default: 30,
				description: 'The length of the appointment. A service sets this for you.',
			},
			{
				displayName: 'Limit',
				name: 'limit',
				type: 'number',
				typeOptions: { minValue: 1 },
				default: 50,
				description: 'Max number of results to return',
			},
			orAnyone,
			service,
			staff,
			{
				displayName: 'Return Refusals as Data',
				name: 'refusalsAsData',
				type: 'boolean',
				default: true,
				description:
					'Whether a refused request (the time is taken, the day can be read two ways, no booking was found) is returned as data with its sentence for the caller, instead of failing the node. On when not set: a voice agent needs that sentence to carry on with the call.',
			},
			{
				displayName: 'Until',
				name: 'to',
				type: 'string',
				default: '',
				placeholder: 'e.g. next friday',
				description: 'The last day to look at, in words or as a date',
			},
		],
	},

	// ------------------------------------------------------------ booking: create
	calendar('booking', ['create'], true, 'The calendar to book in'),
	{
		displayName: 'Day',
		name: 'day',
		type: 'string',
		default: '',
		required: true,
		placeholder: 'e.g. friday, tomorrow, 27 october',
		description:
			"The day in the caller's own words, in any of the six supported languages, or a date such as 2027-01-15. Words that can be read two ways are refused with a question for the caller.",
		displayOptions: show('booking', ['create', 'reschedule']),
	},
	{
		displayName: 'Time',
		name: 'time',
		type: 'string',
		default: '',
		required: true,
		placeholder: 'e.g. 3pm, half past ten, 15:00',
		description:
			"The time in the caller's own words. It is always read in the time zone of the calendar owner.",
		displayOptions: show('booking', ['create', 'reschedule']),
	},
	{
		displayName: 'Options',
		name: 'options',
		type: 'collection',
		placeholder: 'Add option',
		default: {},
		displayOptions: show('booking', ['create']),
		options: [
			{
				displayName: 'Attendee Email',
				name: 'attendeeEmail',
				type: 'string',
				default: '',
				placeholder: 'name@email.com',
				description: 'Optional. With an email, the attendee gets a calendar invitation.',
			},
			{
				displayName: 'Attendee Name',
				name: 'attendeeName',
				type: 'string',
				default: '',
				placeholder: 'e.g. Ana Ruiz',
				description: 'The name of the person the appointment is for',
			},
			{
				displayName: 'Attendee Phone',
				name: 'attendeePhone',
				type: 'string',
				default: '',
				placeholder: 'e.g. +15550100',
				description:
					'The phone number of the caller. With it, the caller can later move or cancel without the confirmation code.',
			},
			callId,
			{
				displayName: 'Duration (Minutes)',
				name: 'durationMinutes',
				type: 'number',
				typeOptions: { minValue: 5 },
				default: 30,
				description: 'The length of the appointment. A service sets this for you.',
			},
			{
				displayName: 'Idempotency Key',
				name: 'idempotencyKey',
				type: 'string',
				default: '',
				description: 'Any text that is the same on a retry, so a retried request cannot book twice',
			},
			{
				displayName: 'Notes',
				name: 'notes',
				type: 'string',
				typeOptions: { rows: 3 },
				default: '',
				description: 'Notes written into the calendar event',
			},
			orAnyone,
			{
				displayName: 'Return Refusals as Data',
				name: 'refusalsAsData',
				type: 'boolean',
				default: true,
				description:
					'Whether a refused request (the time is taken, the day can be read two ways, no booking was found) is returned as data with its sentence for the caller, instead of failing the node. On when not set: a voice agent needs that sentence to carry on with the call.',
			},
			service,
			staff,
			{
				displayName: 'Title',
				name: 'title',
				type: 'string',
				default: '',
				description:
					'The title of the calendar event. A service or the attendee name sets one for you.',
			},
			{
				displayName: 'Weekday Check',
				name: 'weekday',
				type: 'string',
				default: '',
				placeholder: 'e.g. friday',
				description:
					'The day name the caller said. The booking is refused when it does not match the date, which catches a date heard wrong.',
			},
		],
	},

	// ------------------------------------------------------------ booking: find, reschedule, cancel
	{
		displayName: 'Find By',
		name: 'findBy',
		type: 'options',
		noDataExpression: true,
		options: [
			{
				name: 'Confirmation Code',
				value: 'code',
				description: 'The six-digit code the caller got when they booked',
			},
			{
				name: 'Phone',
				value: 'phone',
				description: 'The phone number of a caller with one coming booking',
			},
		],
		default: 'code',
		displayOptions: show('booking', ['find', 'reschedule', 'cancel']),
	},
	{
		displayName: 'Confirmation Code',
		name: 'code',
		type: 'string',
		default: '',
		required: true,
		placeholder: 'e.g. 482913',
		description: 'The six-digit code the caller got when they booked',
		displayOptions: {
			show: { resource: ['booking'], operation: ['find', 'reschedule', 'cancel'], findBy: ['code'] },
		},
	},
	{
		displayName: 'Phone',
		name: 'phone',
		type: 'string',
		default: '',
		required: true,
		placeholder: 'e.g. +15550100',
		description: 'The phone number of the caller, who has one coming booking',
		displayOptions: {
			show: { resource: ['booking'], operation: ['find', 'reschedule', 'cancel'], findBy: ['phone'] },
		},
	},
	{
		displayName: 'Options',
		name: 'options',
		type: 'collection',
		placeholder: 'Add option',
		default: {},
		displayOptions: show('booking', ['find', 'reschedule', 'cancel']),
		options: [
			{
				displayName: 'Calendar ID',
				name: 'calendarId',
				type: 'string',
				default: '',
				placeholder: 'e.g. cal_a1b2c3',
				description: 'Only look at the bookings of this calendar',
			},
			callId,
			{
				displayName: 'Return Refusals as Data',
				name: 'refusalsAsData',
				type: 'boolean',
				default: true,
				description:
					'Whether a refused request (the time is taken, the day can be read two ways, no booking was found) is returned as data with its sentence for the caller, instead of failing the node. On when not set: a voice agent needs that sentence to carry on with the call.',
			},
		],
	},

	// ------------------------------------------------------------ booking: get, get many
	{
		displayName: 'Booking ID or Code',
		name: 'bookingId',
		type: 'string',
		default: '',
		required: true,
		placeholder: 'e.g. 482913',
		description: 'The ID of the booking or its six-digit confirmation code',
		displayOptions: show('booking', ['get']),
	},
	{
		displayName: 'Return All',
		name: 'returnAll',
		type: 'boolean',
		default: false,
		description: 'Whether to return all results or only up to a given limit',
		displayOptions: show('booking', ['getAll']),
	},
	{
		displayName: 'Limit',
		name: 'limit',
		type: 'number',
		typeOptions: { minValue: 1 },
		default: 50,
		description: 'Max number of results to return',
		displayOptions: { show: { resource: ['booking'], operation: ['getAll'], returnAll: [false] } },
	},
	{
		displayName: 'Filters',
		name: 'filters',
		type: 'collection',
		placeholder: 'Add filter',
		default: {},
		displayOptions: show('booking', ['getAll']),
		options: [
			{
				displayName: 'Calendar ID',
				name: 'calendarId',
				type: 'string',
				default: '',
				placeholder: 'e.g. cal_a1b2c3',
				description: 'Only the bookings of this calendar, or of this client with several calendars',
			},
			{
				displayName: 'From',
				name: 'from',
				type: 'string',
				default: '',
				placeholder: 'e.g. tomorrow',
				description: 'The first day, in words or as a date',
			},
			{
				displayName: 'Phone',
				name: 'phone',
				type: 'string',
				default: '',
				description: 'Only the bookings of this phone number',
			},
			{
				displayName: 'Status',
				name: 'status',
				type: 'options',
				options: [
					{ name: 'Cancelled', value: 'cancelled' },
					{ name: 'Confirmed', value: 'confirmed' },
				],
				default: 'confirmed',
			},
			{
				displayName: 'Until',
				name: 'to',
				type: 'string',
				default: '',
				placeholder: 'e.g. tomorrow',
				description: 'The last day, in words or as a date',
			},
		],
	},

	// ------------------------------------------------------------ calendar
	calendar('calendar', ['get'], true, 'The calendar to get'),

	// ------------------------------------------------------------ call
	{
		displayName: 'Call ID',
		name: 'callId',
		type: 'string',
		default: '',
		required: true,
		description:
			'The voice platform ID of the phone call, as it was sent with the requests of that call',
		displayOptions: show('call', ['get']),
	},
	{
		displayName: 'Return All',
		name: 'returnAll',
		type: 'boolean',
		default: false,
		description: 'Whether to return all results or only up to a given limit',
		displayOptions: show('call', ['getMissed']),
	},
	{
		displayName: 'Limit',
		name: 'limit',
		type: 'number',
		typeOptions: { minValue: 1 },
		default: 50,
		description: 'Max number of results to return',
		displayOptions: { show: { resource: ['call'], operation: ['getMissed'], returnAll: [false] } },
	},
	{
		displayName: 'Filters',
		name: 'filters',
		type: 'collection',
		placeholder: 'Add filter',
		default: {},
		displayOptions: show('call', ['getMissed']),
		options: [
			{
				displayName: 'Calendar ID',
				name: 'calendarId',
				type: 'string',
				default: '',
				placeholder: 'e.g. cal_a1b2c3',
				description: 'Only the calls of this calendar, or of this client with several calendars',
			},
			{
				displayName: 'Days',
				name: 'days',
				type: 'number',
				typeOptions: { minValue: 1, maxValue: 30 },
				default: 7,
				description: 'How many days to look back, from 1 to 30',
			},
		],
	},

	// ------------------------------------------------------------ connect link
	{
		displayName: 'Options',
		name: 'options',
		type: 'collection',
		placeholder: 'Add option',
		default: {},
		displayOptions: show('connectLink', ['create']),
		options: [
			{
				displayName: 'Add To',
				name: 'addTo',
				type: 'string',
				default: '',
				placeholder: 'e.g. cal_a1b2c3',
				description:
					'A calendar ID or group ID of a client you already have. The new calendar becomes one more calendar of that client.',
			},
			{
				displayName: 'Client Name',
				name: 'externalId',
				type: 'string',
				default: '',
				placeholder: 'e.g. Park Dental',
				description: 'Your own name or ID for this client',
			},
			{
				displayName: 'Language',
				name: 'language',
				type: 'options',
				options: [
					{ name: 'English', value: 'en' },
					{ name: 'French', value: 'fr' },
					{ name: 'German', value: 'de' },
					{ name: 'Italian', value: 'it' },
					{ name: 'Portuguese', value: 'pt' },
					{ name: 'Spanish', value: 'es' },
				],
				default: 'en',
				description:
					'The language of the page the client sees, and of the sentences for callers of the new calendar',
			},
			{
				displayName: 'Redirect URL',
				name: 'redirectUrl',
				type: 'string',
				default: '',
				placeholder: 'e.g. https://your-agency.com/thanks',
				description: 'Where to send the client after they connected',
			},
			{
				displayName: 'Staff Name',
				name: 'staffName',
				type: 'string',
				default: '',
				placeholder: 'e.g. Dr. Smith',
				description:
					'What callers call the owner of this calendar. Used when a client has several calendars.',
			},
		],
	},
	{
		displayName: 'Connect Link ID',
		name: 'linkId',
		type: 'string',
		default: '',
		required: true,
		placeholder: 'e.g. lnk_a1b2c3',
		displayOptions: show('connectLink', ['get']),
	},
];

type Request = { method: IHttpRequestMethods; path: string; body?: IDataObject; qs?: IDataObject };

function clean(data: IDataObject): IDataObject {
	const out: IDataObject = {};
	for (const [key, value] of Object.entries(data)) {
		if (value === undefined || value === null || value === '') continue;
		out[key] = value;
	}
	return out;
}

function located(context: IExecuteFunctions, name: string, i: number): string {
	return String(context.getNodeParameter(name, i, '', { extractValue: true }) ?? '').trim();
}

function build(
	context: IExecuteFunctions,
	resource: string,
	operation: string,
	i: number,
): Request {
	const text = (name: string) => String(context.getNodeParameter(name, i, '') ?? '').trim();
	const group = (name: string) => context.getNodeParameter(name, i, {}) as IDataObject;
	const segment = (value: string) => encodeURIComponent(value);

	if (resource === 'availability') {
		const options = group('options');
		return {
			method: 'POST',
			path: '/v1/availability',
			body: clean({
				calendar_id: located(context, 'calendar', i),
				from: options.day,
				to: options.to,
				service: options.service,
				duration_minutes: options.service ? undefined : options.durationMinutes,
				staff: options.staff,
				or_anyone: options.orAnyone ? true : undefined,
				limit: options.limit,
				call_id: options.callId,
			}),
		};
	}

	if (resource === 'booking') {
		if (operation === 'create') {
			const options = group('options');
			const attendee = clean({
				name: options.attendeeName,
				phone: options.attendeePhone,
				email: options.attendeeEmail,
			});
			return {
				method: 'POST',
				path: '/v1/bookings',
				body: clean({
					calendar_id: located(context, 'calendar', i),
					day: text('day'),
					time: text('time'),
					attendee: Object.keys(attendee).length ? attendee : undefined,
					service: options.service,
					duration_minutes: options.service ? undefined : options.durationMinutes,
					staff: options.staff,
					or_anyone: options.orAnyone ? true : undefined,
					weekday: options.weekday,
					title: options.title,
					notes: options.notes,
					idempotency_key: options.idempotencyKey,
					call_id: options.callId,
				}),
			};
		}
		if (operation === 'find' || operation === 'reschedule' || operation === 'cancel') {
			const options = group('options');
			const moved = operation === 'reschedule' ? { day: text('day'), time: text('time') } : {};
			return {
				method: 'POST',
				path: `/v1/bookings/${operation}`,
				body: clean({
					...(context.getNodeParameter('findBy', i, 'code') === 'phone'
						? { phone: text('phone') }
						: { code: text('code') }),
					...moved,
					calendar_id: options.calendarId,
					call_id: options.callId,
				}),
			};
		}
		if (operation === 'get') {
			return { method: 'GET', path: `/v1/bookings/${segment(text('bookingId'))}` };
		}
		if (operation === 'getAll') {
			const filters = group('filters');
			return {
				method: 'GET',
				path: '/v1/bookings',
				qs: clean({
					calendar_id: filters.calendarId,
					from: filters.from,
					to: filters.to,
					status: filters.status,
					phone: filters.phone,
				}),
			};
		}
	}

	if (resource === 'calendar') {
		if (operation === 'getAll') return { method: 'GET', path: '/v1/calendars' };
		if (operation === 'get') {
			return { method: 'GET', path: `/v1/calendars/${segment(located(context, 'calendar', i))}` };
		}
	}

	if (resource === 'call') {
		if (operation === 'get') return { method: 'GET', path: `/v1/calls/${segment(text('callId'))}` };
		if (operation === 'getMissed') {
			const filters = group('filters');
			return {
				method: 'GET',
				path: '/v1/missed-bookings',
				qs: clean({
					calendar_id: filters.calendarId,
					days: filters.days,
				}),
			};
		}
	}

	if (resource === 'connectLink') {
		if (operation === 'create') {
			const options = group('options');
			return {
				method: 'POST',
				path: '/v1/connect-links',
				body: clean({
					external_id: options.externalId,
					redirect_url: options.redirectUrl,
					language: options.language,
					add_to: options.addTo,
					staff_name: options.staffName,
				}),
			};
		}
		if (operation === 'get') {
			return { method: 'GET', path: `/v1/connect-links/${segment(text('linkId'))}` };
		}
	}

	throw new NodeOperationError(
		context.getNode(),
		`The operation "${operation}" is not supported for the resource "${resource}"`,
		{ itemIndex: i },
	);
}

// Operations that can return a refusal (with its sentence for the caller) as data.
const REFUSABLE = new Set([
	'availability.get',
	'booking.create',
	'booking.find',
	'booking.reschedule',
	'booking.cancel',
]);

// Lists the API returns in pages, with Return All and Limit in the node.
const PAGED = new Set(['booking.getAll', 'call.getMissed']);

// The API returns at most this many entries in one page.
const PAGE_SIZE = 200;

// One list in the answer becomes one item each, so the next node can loop over them.
const LISTS: Record<string, string> = {
	'booking.getAll': 'bookings',
	'calendar.getAll': 'calendars',
	'call.getMissed': 'missed',
};

export class Saybooked implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'Saybooked',
		name: 'saybooked',
		icon: { light: 'file:../../icons/saybooked.svg', dark: 'file:../../icons/saybooked.dark.svg' },
		group: ['transform'],
		version: 1,
		subtitle: '={{$parameter["operation"] + ": " + $parameter["resource"]}}',
		description:
			"Let a voice agent book, move and cancel appointments in Google Calendar and Outlook from the caller's own words",
		defaults: {
			name: 'Saybooked',
		},
		usableAsTool: true,
		inputs: [NodeConnectionTypes.Main],
		outputs: [NodeConnectionTypes.Main],
		credentials: [{ name: 'saybookedApi', required: true }],
		properties,
	};

	methods = {
		listSearch: {
			async getCalendars(
				this: ILoadOptionsFunctions,
				filter?: string,
			): Promise<INodeListSearchResult> {
				const answer = (await this.helpers.httpRequestWithAuthentication.call(
					this,
					'saybookedApi',
					{
						method: 'GET',
						url: `${BASE_URL}/v1/calendars`,
						json: true,
					},
				)) as { calendars?: IDataObject[] };
				const wanted = (filter ?? '').toLowerCase();
				const seen = new Set<string>();
				const results = [];
				for (const cal of answer.calendars ?? []) {
					// A client with several calendars is booked through its group, so the team shows once.
					const id = String(cal.group_id || cal.id);
					if (seen.has(id)) continue;
					seen.add(id);
					const client = String(cal.client_name || cal.external_id || cal.email || cal.id);
					const name = cal.group_id
						? `${client} (all calendars)`
						: cal.provider === 'sandbox'
							? 'Test calendar'
							: client;
					if (wanted && !`${name} ${id}`.toLowerCase().includes(wanted)) continue;
					results.push({ name, value: id });
				}
				return { results };
			},
		},
	};

	async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
		const items = this.getInputData();
		const out: INodeExecutionData[] = [];

		for (let i = 0; i < items.length; i++) {
			let failure: NodeApiError | NodeOperationError | undefined;
			try {
				const resource = this.getNodeParameter('resource', i) as string;
				const operation = this.getNodeParameter('operation', i) as string;
				const request = build(this, resource, operation, i);
				const list = LISTS[`${resource}.${operation}`];
				const send = async (qs?: IDataObject) =>
					(await this.helpers.httpRequestWithAuthentication.call(this, 'saybookedApi', {
						method: request.method,
						url: `${BASE_URL}${request.path}`,
						body: request.body,
						qs,
						json: true,
						returnFullResponse: true,
						ignoreHttpStatusErrors: true,
					})) as { statusCode: number; body: IDataObject };

				// A list is fetched page by page, following the cursor, until it has enough or the list ends.
				const paged = PAGED.has(`${resource}.${operation}`);
				const wanted = paged
					? (this.getNodeParameter('returnAll', i, false) as boolean)
						? Infinity
						: (this.getNodeParameter('limit', i, 50) as number)
					: Infinity;
				const entries: IDataObject[] = [];
				let cursor: string | undefined;
				let response: { statusCode: number; body: IDataObject };
				for (;;) {
					const qs = paged
						? { ...request.qs, limit: Math.min(PAGE_SIZE, wanted - entries.length), cursor }
						: request.qs;
					response = await send(qs ? clean(qs) : undefined);
					const page = (response.body ?? {}) as IDataObject;
					if (response.statusCode >= 400 || !list || !Array.isArray(page[list])) break;
					entries.push(...(page[list] as IDataObject[]));
					cursor = typeof page.next_cursor === 'string' ? page.next_cursor : undefined;
					if (!cursor || entries.length >= wanted) break;
				}

				const body = (response.body ?? {}) as IDataObject;
				if (response.statusCode >= 400) {
					const error = (body.error ?? {}) as IDataObject;
					const options = REFUSABLE.has(`${resource}.${operation}`)
						? (this.getNodeParameter('options', i, {}) as IDataObject)
						: undefined;
					const refusal =
						options !== undefined &&
						response.statusCode < 500 &&
						![401, 403, 429].includes(response.statusCode) &&
						typeof error.say === 'string' &&
						options.refusalsAsData !== false;
					if (refusal) {
						out.push({ json: { ok: false, ...body }, pairedItem: { item: i } });
					} else {
						failure = new NodeApiError(this.getNode(), body as JsonObject, {
							message: String(error.message ?? `Saybooked answered ${response.statusCode}`),
							description: error.code ? `Code: ${String(error.code)}` : undefined,
							httpCode: String(response.statusCode),
							itemIndex: i,
						});
					}
				} else if (list && Array.isArray(body[list])) {
					for (const entry of entries.slice(0, wanted === Infinity ? undefined : wanted)) {
						out.push({ json: entry, pairedItem: { item: i } });
					}
				} else {
					out.push({ json: body, pairedItem: { item: i } });
				}
			} catch (error) {
				failure =
					error instanceof NodeOperationError
						? error
						: new NodeOperationError(this.getNode(), error as Error, { itemIndex: i });
			}

			if (failure) {
				if (!this.continueOnFail()) throw failure;
				out.push({ json: { error: failure.message }, pairedItem: { item: i } });
			}
		}

		return [out];
	}
}
