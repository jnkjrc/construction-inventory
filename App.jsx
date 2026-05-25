
import React, { useEffect, useMemo, useState } from "react";
import { Plus, Package, Upload, ArrowUpRight, Warehouse, Search, Trash2, Download } from "lucide-react";

const defaultItems = [
  {
    id: "MAT-001",
    name: "Cement",
    category: "Construction Materials",
    storage: "Warehouse Storage",
    unit: "Bag",
    startingQty: 150,
    condition: "Brand New",
    photo: "",
    remarks: "Ready stock",
  },
  {
    id: "MAT-002",
    name: "PVC Pipe",
    category: "Plumbing",
    storage: "Office Storage",
    unit: "Piece",
    startingQty: 40,
    condition: "Used",
    photo: "",
    remarks: "Remaining materials",
  },
];

const defaultItemsOut = [
  {
    date: "2026-05-25",
    itemId: "MAT-001",
    qty: 20,
    releasedTo: "Site Staff",
    project: "Site A",
    approvedBy: "Warehouse Supervisor",
    remarks: "Foundation work",
  },
];

function Card({ children }) {
  return <div className="card">{children}</div>;
}

function Button({ children, ...props }) {
  return <button className="btn" {...props}>{children}</button>;
}

export default function App() {
  const [items, setItems] = useState(() => {
    try {
      const saved = localStorage.getItem("constructionInventoryItems");
      return saved ? JSON.parse(saved) : defaultItems;
    } catch {
      return defaultItems;
    }
  });

  const [itemsOut, setItemsOut] = useState(() => {
    try {
      const saved = localStorage.getItem("constructionInventoryItemsOut");
      return saved ? JSON.parse(saved) : defaultItemsOut;
    } catch {
      return defaultItemsOut;
    }
  });

  useEffect(() => {
    localStorage.setItem("constructionInventoryItems", JSON.stringify(items));
  }, [items]);

  useEffect(() => {
    localStorage.setItem("constructionInventoryItemsOut", JSON.stringify(itemsOut));
  }, [itemsOut]);

  const [search, setSearch] = useState("");

  const [itemForm, setItemForm] = useState({
    id: "",
    name: "",
    category: "Construction Materials",
    storage: "Warehouse Storage",
    unit: "Piece",
    startingQty: "",
    condition: "Brand New",
    photo: "",
    remarks: "",
  });

  const [outForm, setOutForm] = useState({
    date: new Date().toISOString().slice(0, 10),
    itemId: "",
    qty: "",
    releasedTo: "",
    project: "",
    approvedBy: "",
    remarks: "",
  });

  const totalOutByItem = useMemo(() => {
    return itemsOut.reduce((acc, row) => {
      acc[row.itemId] = (acc[row.itemId] || 0) + Number(row.qty || 0);
      return acc;
    }, {});
  }, [itemsOut]);

  const inventory = useMemo(() => {
    return items.map((item) => {
      const totalOut = totalOutByItem[item.id] || 0;
      return {
        ...item,
        totalOut,
        availableQty: Number(item.startingQty || 0) - totalOut,
      };
    });
  }, [items, totalOutByItem]);

  const filteredInventory = inventory.filter((item) => {
    const text = `${item.id} ${item.name} ${item.category} ${item.storage} ${item.condition}`.toLowerCase();
    return text.includes(search.toLowerCase());
  });

  const handlePhotoUpload = (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setItemForm((prev) => ({ ...prev, photo: reader.result }));
    reader.readAsDataURL(file);
  };

  const addItem = (event) => {
    event.preventDefault();
    if (!itemForm.id || !itemForm.name || !itemForm.startingQty) {
      alert("Please fill out Item ID, Material Name, and Starting Quantity.");
      return;
    }

    if (items.some((item) => item.id === itemForm.id)) {
      alert("Item ID already exists. Please use a unique Item ID.");
      return;
    }

    setItems((prev) => [...prev, { ...itemForm, startingQty: Number(itemForm.startingQty) }]);

    setItemForm({
      id: "",
      name: "",
      category: "Construction Materials",
      storage: "Warehouse Storage",
      unit: "Piece",
      startingQty: "",
      condition: "Brand New",
      photo: "",
      remarks: "",
    });
  };

  const releaseItem = (event) => {
    event.preventDefault();
    if (!outForm.itemId || !outForm.qty) {
      alert("Please select an item and enter quantity out.");
      return;
    }

    const selectedItem = inventory.find((item) => item.id === outForm.itemId);
    if (!selectedItem) return;

    const qtyOut = Number(outForm.qty);
    if (qtyOut <= 0 || qtyOut > selectedItem.availableQty) {
      alert("Quantity out cannot be more than the available quantity.");
      return;
    }

    setItemsOut((prev) => [...prev, { ...outForm, qty: qtyOut }]);

    setOutForm({
      date: new Date().toISOString().slice(0, 10),
      itemId: "",
      qty: "",
      releasedTo: "",
      project: "",
      approvedBy: "",
      remarks: "",
    });
  };

  const removeItem = (id) => {
    if (!confirm("Delete this item and its item-out records?")) return;
    setItems((prev) => prev.filter((item) => item.id !== id));
    setItemsOut((prev) => prev.filter((row) => row.itemId !== id));
  };

  const exportBackup = () => {
    const data = {
      items,
      itemsOut,
      exportedAt: new Date().toISOString(),
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "construction-inventory-backup.json";
    link.click();
  };

  const totalItems = inventory.length;
  const lowStock = inventory.filter((item) => item.availableQty <= 5).length;
  const totalAvailable = inventory.reduce((sum, item) => sum + item.availableQty, 0);

  return (
    <div className="page">
      <div className="container">
        <header className="header">
          <div>
            <h1>Construction Inventory Recorder</h1>
            <p>Track office and warehouse materials with photos, stock-out records, and automatic deductions.</p>
          </div>
          <div className="header-actions">
            <div className="search">
              <Search size={18} />
              <input placeholder="Search inventory..." value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>
            <button className="backup-btn" onClick={exportBackup}><Download size={16} /> Backup</button>
          </div>
        </header>

        <section className="stats">
          <Card><Package /><div><span>Total Materials</span><strong>{totalItems}</strong></div></Card>
          <Card><Warehouse /><div><span>Total Available Qty</span><strong>{totalAvailable}</strong></div></Card>
          <Card><ArrowUpRight /><div><span>Low Stock Items</span><strong>{lowStock}</strong></div></Card>
        </section>

        <section className="forms">
          <Card>
            <h2>Add Material</h2>
            <form onSubmit={addItem} className="form-grid">
              <input placeholder="Item ID e.g. MAT-001" value={itemForm.id} onChange={(e) => setItemForm({ ...itemForm, id: e.target.value })} />
              <input placeholder="Material Name" value={itemForm.name} onChange={(e) => setItemForm({ ...itemForm, name: e.target.value })} />
              <select value={itemForm.category} onChange={(e) => setItemForm({ ...itemForm, category: e.target.value })}>
                <option>Construction Materials</option><option>Electrical</option><option>Plumbing</option><option>Tools</option><option>Safety Equipment</option><option>Office Supplies</option><option>Others</option>
              </select>
              <select value={itemForm.storage} onChange={(e) => setItemForm({ ...itemForm, storage: e.target.value })}>
                <option>Office Storage</option><option>Warehouse Storage</option>
              </select>
              <input placeholder="Unit e.g. Bag, PCS, Roll" value={itemForm.unit} onChange={(e) => setItemForm({ ...itemForm, unit: e.target.value })} />
              <input type="number" min="0" placeholder="Starting Quantity" value={itemForm.startingQty} onChange={(e) => setItemForm({ ...itemForm, startingQty: e.target.value })} />
              <select value={itemForm.condition} onChange={(e) => setItemForm({ ...itemForm, condition: e.target.value })}>
                <option>Brand New</option><option>Used</option>
              </select>
              <label className="upload"><Upload size={16} /> Upload Photo<input type="file" accept="image/*" onChange={handlePhotoUpload} /></label>
              {itemForm.photo && <img className="preview" src={itemForm.photo} alt="Preview" />}
              <textarea placeholder="Remarks" value={itemForm.remarks} onChange={(e) => setItemForm({ ...itemForm, remarks: e.target.value })} />
              <Button type="submit"><Plus size={16} /> Add to Inventory</Button>
            </form>
          </Card>

          <Card>
            <h2>Release / Items Out</h2>
            <form onSubmit={releaseItem} className="form-grid">
              <input type="date" value={outForm.date} onChange={(e) => setOutForm({ ...outForm, date: e.target.value })} />
              <select value={outForm.itemId} onChange={(e) => setOutForm({ ...outForm, itemId: e.target.value })}>
                <option value="">Select Item</option>
                {inventory.map((item) => <option key={item.id} value={item.id}>{item.id} - {item.name} ({item.availableQty} left)</option>)}
              </select>
              <input type="number" min="1" placeholder="Quantity Out" value={outForm.qty} onChange={(e) => setOutForm({ ...outForm, qty: e.target.value })} />
              <input placeholder="Released To" value={outForm.releasedTo} onChange={(e) => setOutForm({ ...outForm, releasedTo: e.target.value })} />
              <input placeholder="Project / Site" value={outForm.project} onChange={(e) => setOutForm({ ...outForm, project: e.target.value })} />
              <input placeholder="Approved By" value={outForm.approvedBy} onChange={(e) => setOutForm({ ...outForm, approvedBy: e.target.value })} />
              <textarea placeholder="Remarks" value={outForm.remarks} onChange={(e) => setOutForm({ ...outForm, remarks: e.target.value })} />
              <Button type="submit">Record Item Out</Button>
            </form>
          </Card>
        </section>

        <Card>
          <h2>Inventory List</h2>
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>Photo</th><th>Item ID</th><th>Material</th><th>Category</th><th>Storage</th><th>Unit</th><th>Starting</th><th>Out</th><th>Available</th><th>Condition</th><th>Remarks</th><th>Action</th></tr>
              </thead>
              <tbody>
                {filteredInventory.map((item) => (
                  <tr key={item.id}>
                    <td>{item.photo ? <img className="thumb" src={item.photo} alt={item.name} /> : <div className="no-photo">No Photo</div>}</td>
                    <td><strong>{item.id}</strong></td><td>{item.name}</td><td>{item.category}</td><td>{item.storage}</td><td>{item.unit}</td><td>{item.startingQty}</td><td>{item.totalOut}</td><td className={item.availableQty <= 5 ? "danger" : "ok"}>{item.availableQty}</td><td>{item.condition}</td><td>{item.remarks}</td>
                    <td><button className="icon-btn" onClick={() => removeItem(item.id)}><Trash2 size={16} /></button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <Card>
          <h2>Items Out History</h2>
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>Date</th><th>Item ID</th><th>Material</th><th>Qty Out</th><th>Released To</th><th>Project/Site</th><th>Approved By</th><th>Remarks</th></tr>
              </thead>
              <tbody>
                {itemsOut.map((row, index) => {
                  const item = items.find((entry) => entry.id === row.itemId);
                  return <tr key={`${row.itemId}-${index}`}><td>{row.date}</td><td><strong>{row.itemId}</strong></td><td>{item?.name || "Unknown"}</td><td>{row.qty}</td><td>{row.releasedTo}</td><td>{row.project}</td><td>{row.approvedBy}</td><td>{row.remarks}</td></tr>;
                })}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
    </div>
  );
}
