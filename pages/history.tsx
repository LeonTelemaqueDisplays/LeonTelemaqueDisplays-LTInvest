import React from 'react';
import dynamic from 'next/dynamic';

const Sidebar = dynamic(() => import('../components/Sidebar'), { ssr: false });
const Topbar = dynamic(() => import('../components/Topbar'), { ssr: false });
const TransactionsTable = dynamic(() => import('../components/TransactionsTable'), { ssr: false });
const AccountLedger = dynamic(() => import('../components/AccountLedger'), { ssr: false });

export default function HistoryPage() {
  return (
    <div style={{ display: 'flex', minHeight: '100vh' }}>
      <Sidebar />
      <main style={{ padding: '2rem', flex: 1 }}>
        <Topbar title="Account Activity" />
        <div className="layout-grid">
          <div className="row-full">
            <AccountLedger />
            <div className="card">
              <h3 style={{ marginTop: 0 }}>Add Transaction</h3>
              <TransactionsTable showList={false} />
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
