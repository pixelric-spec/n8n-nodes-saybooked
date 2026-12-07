import type {
	IAuthenticateGeneric,
	Icon,
	ICredentialTestRequest,
	ICredentialType,
	INodeProperties,
} from 'n8n-workflow';

export class SaybookedApi implements ICredentialType {
	name = 'saybookedApi';

	displayName = 'Saybooked API';

	icon: Icon = { light: 'file:../icons/saybooked.svg', dark: 'file:../icons/saybooked.dark.svg' };

	documentationUrl = 'https://saybooked.com/docs#quickstart';

	properties: INodeProperties[] = [
		{
			displayName: 'API Key',
			name: 'apiKey',
			type: 'string',
			typeOptions: { password: true },
			default: '',
			required: true,
			placeholder: 'sk_...',
			description:
				'Create a free key in your Saybooked dashboard under Agent setup. It starts with sk_.',
		},
	];

	authenticate: IAuthenticateGeneric = {
		type: 'generic',
		properties: {
			headers: {
				Authorization: '=Bearer {{$credentials.apiKey}}',
			},
		},
	};

	test: ICredentialTestRequest = {
		request: {
			baseURL: 'https://saybooked.com',
			url: '/v1/usage',
			method: 'GET',
		},
	};
}
