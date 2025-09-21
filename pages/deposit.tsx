import React from 'react';
import Sidebar from '../components/Sidebar';
import Topbar from '../components/Topbar';
import TransactionsTable from '../components/TransactionsTable';

export default function DepositPage() {
  return (
    <div style={{ display: 'flex', minHeight: '100vh' }}>
      <Sidebar />
      <main style={{ padding: '2rem', flex: 1 }}>
        <Topbar title="Deposit" />
        <div className="layout-grid">
          <div className="card">
            <h3 style={{ marginTop: 0 }}>Add a Deposit</h3>
            <TransactionsTable showList={false} />
            <div style={{ color: '#9ca3af', marginTop: 8, fontSize: 12 }}>
              Tip: Use the History page to view, edit, or export your past transactions.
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
