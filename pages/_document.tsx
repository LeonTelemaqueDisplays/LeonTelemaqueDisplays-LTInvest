import Document, { Html, Head, Main, NextScript, DocumentContext } from 'next/document';

class MyDocument extends Document {
	static async getInitialProps(ctx: DocumentContext) {
		const initialProps = await Document.getInitialProps(ctx);
		return { ...initialProps };
	}

	render() {
		return (
				<Html>
					<Head>
						<meta name="theme-color" content="#0b0f1a" />
						<meta name="description" content="LTInvest — AI Investment Dashboard with real market data, charts, and an assistant." />
						<link rel="icon" href="/favicon.ico" />
						<link rel="apple-touch-icon" href="/apple-touch-icon.png" />
					</Head>
				<body>
					<Main />
					<NextScript />
				</body>
			</Html>
		);
	}
}

export default MyDocument;

