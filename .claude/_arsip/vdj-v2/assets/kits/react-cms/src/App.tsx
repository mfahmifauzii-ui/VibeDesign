import { useEffect, useState } from 'react';
import { Button, Card, Input, Select, Table, Tabs, Tag, Toaster, toast, type AsyncState, type Column } from './ui';

// Shell: standard navigation + work area. The world lends type, palette, density and one signature move
// (see DESIGN.md); layout and controls stay the ones people already know. Replace every [ISI ...].

type Row = { id: number; name: string; status: 'terbit' | 'draf'; updated: string };

function useRows(): [AsyncState<Row>, () => void] {
  const [state, setState] = useState<AsyncState<Row>>({ status: 'loading' });
  const load = () => {
    setState({ status: 'loading' });
    // [ISI sumber data nyata: ganti dengan fetch ke API proyek ini; jangan data karangan di produksi]
    fetch('/api/entries').then(r => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((rows: Row[]) => setState({ status: 'ready', rows }))
      .catch(() => setState({ status: 'error', message: 'Data tidak bisa dimuat. Periksa koneksi lalu coba lagi.', retry: load }));
  };
  useEffect(load, []);
  return [state, load];
}

const columns: Column<Row>[] = [
  { key: 'name', header: '[ISI kolom 1]', sortable: true },
  { key: 'status', header: '[ISI kolom 2]', render: r => <Tag tone={r.status === 'terbit' ? 'good' : 'neutral'}>{r.status}</Tag>, sortable: true },
  { key: 'updated', header: '[ISI kolom 3]', align: 'right', sortable: true },
];

export default function App() {
  const [rows, reload] = useRows();
  return (
    <div className="shell">
      <aside className="shell__nav" aria-label="Navigasi utama">
        <a className="brand" href="./">[ISI nama produk]</a>
        <nav><a href="#daftar" aria-current="page">[ISI menu 1]</a><a href="#pengaturan">[ISI menu 2]</a></nav>
      </aside>
      <div className="shell__main">
        <header className="shell__top"><h1>[ISI judul layar]</h1><Button onClick={() => toast('[ISI pesan sukses]', 'good')}>[ISI aksi utama]</Button></header>
        <main id="daftar">
          <Tabs tabs={[
            { id: 'a', label: '[ISI tab 1]', panel: <Card title="[ISI judul kartu]" actions={<Button variant="ghost" onClick={reload}>Muat ulang</Button>}><Table columns={columns} state={rows} empty="[ISI keadaan kosong: apa yang bisa dilakukan pengguna]" /></Card> },
            { id: 'b', label: '[ISI tab 2]', panel: <Card title="[ISI judul form]"><form className="form" onSubmit={e => { e.preventDefault(); toast('[ISI pesan tersimpan]', 'good'); }}><Input label="[ISI label]" required /><Select label="[ISI label]" options={[{ value: '', label: '[ISI pilihan]' }]} /><Button type="submit">Simpan</Button></form></Card> },
          ]} />
        </main>
      </div>
      <Toaster />
    </div>
  );
}
