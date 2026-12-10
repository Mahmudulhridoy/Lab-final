import Navbar from './Navbar';

export default function Layout({ children }) {
  return (
    <div className="app-shell">
      <Navbar />
      <main className="main-container">{children}</main>
      <footer className="footer">
        Daffodil International University &middot; Team 7 Lost and Found Portal
      </footer>
    </div>
  );
}
