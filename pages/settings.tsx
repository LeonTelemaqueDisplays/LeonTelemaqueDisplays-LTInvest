import React from 'react';
import Sidebar from '../components/Sidebar';
import Topbar from '../components/Topbar';

type Theme = 'dark' | 'light';

export default function SettingsPage() {
	const [theme, setTheme] = React.useState<Theme>('dark');

	React.useEffect(() => {
		try {
			const saved = localStorage.getItem('theme') as Theme | null;
			if (saved === 'light' || saved === 'dark') setTheme(saved);
		} catch {}
	}, []);

	React.useEffect(() => {
		try { localStorage.setItem('theme', theme); } catch {}
		const root = document.documentElement;
		if (theme === 'light') root.setAttribute('data-theme', 'light');
		else root.removeAttribute('data-theme');
	}, [theme]);

	return (
		<div style={{ display: 'flex', minHeight: '100vh' }}>
			<Sidebar />
			<main style={{ padding: '2rem', flex: 1 }}>
				<Topbar title="Settings" />
				<div className="layout-grid">
					<div className="card">
						<h3 style={{ marginTop: 0 }}>Appearance</h3>
						<div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
							<label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
								<input
									type="radio"
									name="theme"
									value="dark"
									checked={theme === 'dark'}
									onChange={() => setTheme('dark')}
								/>
								Dark
							</label>
							<label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
								<input
									type="radio"
									name="theme"
									value="light"
									checked={theme === 'light'}
									onChange={() => setTheme('light')}
								/>
								Light
							</label>
						</div>
					</div>
				</div>
			</main>
		</div>
	);
}

export async function getServerSideProps() {
	return { props: {} };
}

