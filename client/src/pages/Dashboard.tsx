import React, { useEffect, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';

export default function Dashboard() {
  const navigate = useNavigate();
  const [user, setUser] = useState<any>(null);
  const [view, setView] = useState<string>('organizations');

  useEffect(() => {
    fetch('/auth/status')
      .then(r => r.json())
      .then(d => {
        if (!d.user) navigate('/login');
        else setUser(d.user);
      });
  }, []);

  if (!user) return <div>Loading...</div>;

  return (
    <div className="dashboard">
      <header>
        <h1>Welcome {user.username || user.googleId}</h1>
        <button onClick={()=>{fetch('/auth/logout');navigate('/login');}}>Logout</button>
      </header>
      <nav>
        <button onClick={()=>setView('organizations')}>Organizations</button>
        <button onClick={()=>setView('images')}>Images</button>
        {user.role==='admin' && <button onClick={()=>setView('admin')}>Admin</button>}
      </nav>
      <main>{viewComponent(view)}</main>
    </div>
  );
}

function viewComponent(view: string) {
  switch(view) {
    case 'organizations': return <Organizations />;
    case 'images': return <Images />;
    case 'admin': return <Admin />;
    default: return null;
  }
}

function Images(){
  const [images, setImages] = useState<any[]>([]);
  const [file, setFile] = useState<File | null>(null);
  const [version, setVersion] = useState<string>('1.0');
  const [loading, setLoading] = useState<boolean>(false);
  const [showForm, setShowForm] = useState<boolean>(false);

  const fetchImages = () => fetch('/api/images').then(r=>r.json()).then(setImages).catch(()=>setImages([]));
  useEffect(()=>{fetchImages();},[]);

  async function handleUpload(e: React.FormEvent) {
    e.preventDefault();
    if (!file) return alert('select a file');
    const fd = new FormData();
    fd.append('file', file);
    fd.append('version', version);
    setLoading(true);
    try {
      const res = await fetch('/api/images', { method: 'POST', body: fd });
      if (!res.ok) {
        const err = await res.json().catch(()=>({ error: 'upload failed' }));
        alert(err.error || 'upload failed');
      } else {
        setFile(null);
        setVersion('1.0');
        fetchImages();
      }
    } finally { setLoading(false); }
  }

  async function handleDelete(id: string) {
    if (!confirm('Delete image?')) return;
    const res = await fetch(`/api/images/${id}`, { method: 'DELETE' });
    if (res.ok) fetchImages(); else alert('delete failed');
  }

  return (
    <div>
      <h2>Images</h2>
      <div style={{ marginBottom: 12 }}>
        <button onClick={()=>setShowForm(s=>!s)}>{showForm ? 'Hide' : 'Add'} Image</button>
      </div>

      {showForm && (
        <form onSubmit={handleUpload} style={{ marginBottom: 12 }}>
          <input type="file" onChange={ev=>setFile(ev.target.files?.[0]||null)} />
          <input style={{ marginLeft: 8 }} value={version} onChange={ev=>setVersion(ev.target.value)} />
          <button type="submit" disabled={loading} style={{ marginLeft: 8 }}>{loading? 'Uploading...' : 'Upload'}</button>
        </form>
      )}

      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead>
          <tr>
            <th style={{ textAlign: 'left', borderBottom: '1px solid #ddd' }}>Filename</th>
            <th style={{ borderBottom: '1px solid #ddd' }}>Version</th>
            <th style={{ borderBottom: '1px solid #ddd' }}>Size</th>
            <th style={{ borderBottom: '1px solid #ddd' }}>Created</th>
            <th style={{ borderBottom: '1px solid #ddd' }}>Actions</th>
          </tr>
        </thead>
        <tbody>
          {images.map(i=> (
            <tr key={i._id}>
              <td style={{ padding: '8px 4px' }}>{i.filename}</td>
              <td style={{ textAlign: 'center' }}>{i.version}</td>
              <td style={{ textAlign: 'right' }}>{i.size}</td>
              <td style={{ textAlign: 'center' }}>{new Date(i.createdAt).toLocaleString()}</td>
              <td style={{ textAlign: 'center' }}>
                <a href={`/api/images/${i._id}/download`} style={{ marginRight: 8 }}>Download</a>
                <button onClick={()=>handleDelete(i._id)}>Delete</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Organizations(){
  const [orgs, setOrgs] = useState<any[]>([]);
  const [selectedOrgId, setSelectedOrgId] = useState<string | null>(null);
  const [orgName, setOrgName] = useState<string>('');
  const [showAddForm, setShowAddForm] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(false);

  const fetchOrgs = () => fetch('/api/organizations').then(r=>r.json()).then(setOrgs).catch(()=>setOrgs([]));
  useEffect(()=>{fetchOrgs();},[]);

  async function handleAddOrg(e: React.FormEvent) {
    e.preventDefault();
    if (!orgName.trim()) return alert('enter organization name');
    setLoading(true);
    try {
      const res = await fetch('/api/organizations', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({ name: orgName })
      });
      if (!res.ok) {
        const err = await res.json().catch(()=>({ error: 'add org failed' }));
        alert(err.error || 'add org failed');
      } else {
        setOrgName('');
        setShowAddForm(false);
        fetchOrgs();
      }
    } finally { setLoading(false); }
  }

  async function handleDeleteOrg(id: string) {
    if (!confirm('Delete organization and all fleets?')) return;
    const res = await fetch(`/api/organizations/${id}`, { method: 'DELETE' });
    if (res.ok) {
      setSelectedOrgId(null);
      fetchOrgs();
    } else alert('delete org failed');
  }

  const selectedOrg = orgs.find(o => o._id === selectedOrgId);
  if (selectedOrg) {
    return <Fleets org={selectedOrg} onBack={()=>{setSelectedOrgId(null);fetchOrgs();}} />;
  }

  return (
    <div>
      <h2>Organizations</h2>
      <div style={{ marginBottom: 12 }}>
        <button onClick={()=>setShowAddForm(s=>!s)}>{showAddForm ? 'Hide' : 'Add'} Organization</button>
      </div>

      {showAddForm && (
        <form onSubmit={handleAddOrg} style={{ marginBottom: 12 }}>
          <input
            placeholder="Organization name"
            value={orgName}
            onChange={ev=>setOrgName(ev.target.value)}
          />
          <button type="submit" disabled={loading} style={{ marginLeft: 8 }}>{loading? 'Adding...' : 'Add'}</button>
        </form>
      )}

      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead>
          <tr>
            <th style={{ textAlign: 'left', borderBottom: '1px solid #ddd' }}>Organization Name</th>
            <th style={{ borderBottom: '1px solid #ddd' }}>Actions</th>
          </tr>
        </thead>
        <tbody>
          {orgs.map(o => (
            <tr key={o._id}>
              <td style={{ padding: '8px 4px' }}>
                <button onClick={()=>setSelectedOrgId(o._id)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#0066cc', textDecoration: 'underline' }}>
                  {o.name}
                </button>
              </td>
              <td style={{ textAlign: 'center' }}>
                <button onClick={()=>handleDeleteOrg(o._id)}>Delete</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Fleets({org, onBack}: {org: any, onBack: ()=>void}){
  const [fleets, setFleets] = useState<any[]>([]);
  const [selectedFleetId, setSelectedFleetId] = useState<string | null>(null);
  const [fleetName, setFleetName] = useState<string>('');
  const [showAddForm, setShowAddForm] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(false);

  const fetchFleets = () => fetch(`/api/orgs/${org._id}/fleets`).then(r=>r.json()).then(setFleets).catch(()=>setFleets([]));
  useEffect(()=>{fetchFleets();},[org._id]);

  async function handleAddFleet(e: React.FormEvent) {
    e.preventDefault();
    if (!fleetName.trim()) return alert('enter fleet name');
    setLoading(true);
    try {
      const res = await fetch(`/api/orgs/${org._id}/fleets`, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({ name: fleetName })
      });
      if (!res.ok) {
        const err = await res.json().catch(()=>({ error: 'add fleet failed' }));
        alert(err.error || 'add fleet failed');
      } else {
        setFleetName('');
        setShowAddForm(false);
        fetchFleets();
      }
    } finally { setLoading(false); }
  }

  async function handleDeleteFleet(id: string) {
    if (!confirm('Delete fleet and all devices?')) return;
    const res = await fetch(`/api/orgs/${org._id}/fleets/${id}`, { method: 'DELETE' });
    if (res.ok) {
      setSelectedFleetId(null);
      fetchFleets();
    } else alert('delete fleet failed');
  }

  const selectedFleet = fleets.find(f => f._id === selectedFleetId);

  if (selectedFleet) {
    return <FleetDevices fleet={selectedFleet} org={org} onBack={()=>{setSelectedFleetId(null);fetchFleets();}} />;
  }

  return (
    <div>
      <h2>Fleets</h2>
      <button onClick={onBack} style={{ marginBottom: 12 }}>Back to Organizations</button>
      <div style={{ marginBottom: 12 }}>
        <button onClick={()=>setShowAddForm(s=>!s)}>{showAddForm ? 'Hide' : 'Add'} Fleet</button>
      </div>

      {showAddForm && (
        <form onSubmit={handleAddFleet} style={{ marginBottom: 12 }}>
          <input
            placeholder="Fleet name"
            value={fleetName}
            onChange={ev=>setFleetName(ev.target.value)}
          />
          <button type="submit" disabled={loading} style={{ marginLeft: 8 }}>{loading? 'Adding...' : 'Add'}</button>
        </form>
      )}

      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead>
          <tr>
            <th style={{ textAlign: 'left', borderBottom: '1px solid #ddd' }}>Fleet Name</th>
            <th style={{ borderBottom: '1px solid #ddd' }}>Actions</th>
          </tr>
        </thead>
        <tbody>
          {fleets.map(f => (
            <tr key={f._id}>
              <td style={{ padding: '8px 4px' }}>
                <button onClick={()=>setSelectedFleetId(f._id)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#0066cc', textDecoration: 'underline' }}>
                  {f.name}
                </button>
              </td>
              <td style={{ textAlign: 'center' }}>
                <button onClick={()=>handleDeleteFleet(f._id)}>Delete</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function FleetDevices({ fleet, org, onBack }: { fleet: any, org: any, onBack: ()=>void }) {
  const [devices, setDevices] = useState<any[]>([]);
  const [images, setImages] = useState<any[]>([]);
  const [deviceId, setDeviceId] = useState<string>('');
  const [file, setFile] = useState<File | null>(null);
  const [version, setVersion] = useState<string>('1.0');
  const [showAddDeviceForm, setShowAddDeviceForm] = useState<boolean>(false);
  const [showAddImageForm, setShowAddImageForm] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(false);
  const [selectedDeviceForImage, setSelectedDeviceForImage] = useState<string | null>(null);

  const fetchDevices = () => fetch(`/api/orgs/${org._id}/fleets/${fleet._id}/devices`).then(r=>r.json()).then(setDevices).catch(()=>setDevices([]));
  const fetchImages = () => fetch(`/api/orgs/${org._id}/fleets/${fleet._id}/images`).then(r=>r.json()).then(setImages).catch(()=>setImages([]));
  
  useEffect(()=>{
    fetchDevices();
    fetchImages();
  },[fleet._id, org._id]);

  async function handleRegisterDevice(e: React.FormEvent) {
    e.preventDefault();
    if (!deviceId.trim()) return alert('enter device id');
    setLoading(true);
    try {
      const res = await fetch(`/api/orgs/${org._id}/fleets/${fleet._id}/devices`, {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({ deviceId })
      });
      if (!res.ok) {
        const err = await res.json().catch(()=>({ error: 'register device failed' }));
        alert(err.error || 'register device failed');
      } else {
        setDeviceId('');
        setShowAddDeviceForm(false);
        fetchDevices();
      }
    } finally { setLoading(false); }
  }

  async function handleUploadImage(e: React.FormEvent) {
    e.preventDefault();
    if (!file) return alert('select a file');
    const fd = new FormData();
    fd.append('file', file);
    fd.append('version', version);
    setLoading(true);
    try {
      const res = await fetch(`/api/orgs/${org._id}/fleets/${fleet._id}/images`, { method: 'POST', body: fd });
      if (!res.ok) {
        const err = await res.json().catch(()=>({ error: 'upload failed' }));
        alert(err.error || 'upload failed');
      } else {
        setFile(null);
        setVersion('1.0');
        setShowAddImageForm(false);
        fetchImages();
      }
    } finally { setLoading(false); }
  }

  async function handleDeleteDevice(deviceId: string) {
    if (!confirm('Remove device from fleet?')) return;
    const res = await fetch(`/api/orgs/${org._id}/fleets/${fleet._id}/devices/${deviceId}`, { method: 'DELETE' });
    if (res.ok) fetchDevices(); else alert('delete device failed');
  }

  async function handleBindImage(deviceId: string, imageId: string) {
    const res = await fetch(`/api/orgs/${org._id}/fleets/${fleet._id}/devices/${deviceId}/image`, {
      method: 'PUT',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({ imageId })
    });
    if (res.ok) {
      setSelectedDeviceForImage(null);
      fetchDevices();
    } else alert('bind image failed');
  }

  return (
    <div>
      <h2>{fleet.name}</h2>
      <button onClick={onBack} style={{ marginBottom: 12 }}>Back to Fleets</button>

      <div style={{ marginBottom: 16 }}>
        <h3>Images</h3>
        <button onClick={()=>setShowAddImageForm(s=>!s)} style={{ marginBottom: 8 }}>{showAddImageForm ? 'Hide' : 'Add'} Image</button>
        
        {showAddImageForm && (
          <form onSubmit={handleUploadImage} style={{ marginBottom: 12 }}>
            <input type="file" onChange={ev=>setFile(ev.target.files?.[0]||null)} />
            <input style={{ marginLeft: 8 }} value={version} onChange={ev=>setVersion(ev.target.value)} placeholder="version" />
            <button type="submit" disabled={loading} style={{ marginLeft: 8 }}>{loading? 'Uploading...' : 'Upload'}</button>
          </form>
        )}

        <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: 16 }}>
          <thead>
            <tr>
              <th style={{ textAlign: 'left', borderBottom: '1px solid #ddd' }}>Filename</th>
              <th style={{ borderBottom: '1px solid #ddd' }}>Version</th>
            </tr>
          </thead>
          <tbody>
            {images.map(i => (
              <tr key={i._id}>
                <td style={{ padding: '8px 4px' }}>{i.filename}</td>
                <td style={{ textAlign: 'center' }}>{i.version}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div>
        <h3>Devices</h3>
        <button onClick={()=>setShowAddDeviceForm(s=>!s)} style={{ marginBottom: 8 }}>{showAddDeviceForm ? 'Hide' : 'Register'} Device</button>

        {showAddDeviceForm && (
          <form onSubmit={handleRegisterDevice} style={{ marginBottom: 12 }}>
            <input
              placeholder="Device ID"
              value={deviceId}
              onChange={ev=>setDeviceId(ev.target.value)}
            />
            <button type="submit" disabled={loading} style={{ marginLeft: 8 }}>{loading? 'Registering...' : 'Register'}</button>
          </form>
        )}

        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr>
              <th style={{ textAlign: 'left', borderBottom: '1px solid #ddd' }}>Device ID</th>
              <th style={{ textAlign: 'left', borderBottom: '1px solid #ddd' }}>Current Image</th>
              <th style={{ borderBottom: '1px solid #ddd' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {devices.map(d => (
              <tr key={d._id}>
                <td style={{ padding: '8px 4px' }}>{d.deviceId}</td>
                <td style={{ padding: '8px 4px' }}>
                  {d.currentImage ? d.currentImage.filename : 'None'}
                </td>
                <td style={{ textAlign: 'center' }}>
                  <button onClick={()=>setSelectedDeviceForImage(d.deviceId)} style={{ marginRight: 8 }}>Change Image</button>
                  <button onClick={()=>handleDeleteDevice(d.deviceId)}>Remove</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {selectedDeviceForImage && (
          <div style={{ marginTop: 16, padding: 12, border: '1px solid #ddd', background: '#f9f9f9' }}>
            <h4>Select Image for {selectedDeviceForImage}</h4>
            {images.length === 0 ? (
              <p>No images available. Upload one first.</p>
            ) : (
              <div>
                {images.map(img => (
                  <button
                    key={img._id}
                    onClick={()=>handleBindImage(selectedDeviceForImage, img._id)}
                    style={{ display: 'block', marginBottom: 8, width: '100%', textAlign: 'left' }}
                  >
                    {img.filename} (v{img.version})
                  </button>
                ))}
              </div>
            )}
            <button onClick={()=>setSelectedDeviceForImage(null)} style={{ marginTop: 8 }}>Cancel</button>
          </div>
        )}
      </div>
    </div>
  );
}
function Admin(){
  const [users,setUsers]=useState<any[]>([]);
  useEffect(()=>{fetch('/api/admin/users').then(r=>r.json()).then(setUsers);},[]);
  return (<div><h2>Admin</h2>{users.map(u=><div key={u._id}>{u.username} [{u.role}]</div>)}</div>);
}

// placeholder view state
// view state is managed inside the Dashboard component via React state
