
import { useState, useRef } from "react";
import {
  LayoutDashboard,
  PlusCircle,
  Package,
  ClipboardList,
  Building2,
  User,
  Settings,
  LogOut,
  Upload,
  Trash2,
  Plus,
} from "lucide-react";

import { apiRequest, collectFieldErrors } from "../utils/api";
import "./AddDonations.css";

function AddDonation() {
  const photoInputRef = useRef(null);

  const initialValues = {
    itemName: "",
    category: "",
    condition: "",
    description: "",
    quantity: 1,
    availability: "Available now",
    contactName: "",
    phone: "",
    address: "",
    landmark: "",
    area: "",
    city: "",
    state: "",
    pinCode: "",
    bundleName: "",
  };

  const [photos, setPhotos] = useState([]);
  const [bundleEnabled, setBundleEnabled] = useState(false);
  const [bundleItems, setBundleItems] = useState([
    { name: "", quantity: 1 },
  ]);
  const [values, setValues] = useState(initialValues);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitMessage, setSubmitMessage] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});

  const handleChange = (e) => {
    const { name, value } = e.target;

    setValues((current) => ({
      ...current,
      [name]: value,
    }));

    setFieldErrors((current) => ({
      ...current,
      [name]: "",
    }));

    setSubmitMessage("");
  };

  const handlePhotoChange = (e) => {
    const selectedFiles = Array.from(e.target.files);

    setPhotos((current) => [...current, ...selectedFiles]);
    e.target.value = "";
  };

  const removePhoto = (index) => {
    setPhotos((current) =>
      current.filter((_, i) => i !== index)
    );
  };

  const addBundleItem = () => {
    setBundleItems((current) => [
      ...current,
      { name: "", quantity: 1 },
    ]);
  };

  const removeBundleItem = (index) => {
    setBundleItems((current) =>
      current.filter((_, i) => i !== index)
    );
  };

  const updateBundleItem = (index, field, value) => {
    setBundleItems((current) =>
      current.map((item, i) =>
        i === index ? { ...item, [field]: value } : item
      )
    );
  };

  const handleCancel = () => {
    setValues({ ...initialValues });
    setPhotos([]);
    setBundleEnabled(false);
    setBundleItems([{ name: "", quantity: 1 }]);
    setFieldErrors({});
    setSubmitMessage("");

    if (photoInputRef.current) {
      photoInputRef.current.value = "";
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    setIsSubmitting(true);
    setSubmitMessage("");
    setFieldErrors({});

    try {
      const formData = new FormData();

      Object.entries(values).forEach(([key, value]) => {
        formData.append(key, String(value));
      });

      formData.append("isBundle", String(bundleEnabled));

      formData.append(
        "bundleItems",
        JSON.stringify(bundleEnabled ? bundleItems : [])
      );

      photos.forEach((photo) => {
        formData.append("photos", photo);
      });

      await apiRequest("/donations", {
        method: "POST",
        body: formData,
      });

      setSubmitMessage("Donation added successfully!");

      setValues({ ...initialValues });
      setPhotos([]);
      setBundleEnabled(false);
      setBundleItems([{ name: "", quantity: 1 }]);

      if (photoInputRef.current) {
        photoInputRef.current.value = "";
      }
    } catch (error) {
      setSubmitMessage(
        error.message || "Unable to submit donation. Please try again."
      );

      setFieldErrors(
        collectFieldErrors(error, [
          "itemName",
          "category",
          "condition",
          "description",
          "quantity",
          "availability",
          "contactName",
          "phone",
          "address",
          "landmark",
          "area",
          "city",
          "state",
          "pinCode",
          "bundleName",
          "bundleItems",
        ])
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="donation-layout">
      <aside className="donation-sidebar">
        <h2>ReUseHub</h2>
        <p className="donation-role">Individual</p>

        <nav>
          <a href="#"><LayoutDashboard /> Dashboard</a>
          <a href="#" className="active"><PlusCircle /> Add Donation</a>
          <a href="#"><Package /> My Listings</a>
          <a href="#"><ClipboardList /> My Requests</a>
          <a href="#"><Building2 /> NGO Requirements</a>
          <a href="#"><User /> Profile</a>
          <a href="#"><Settings /> Settings</a>
          <a href="#"><LogOut /> Logout</a>
        </nav>
      </aside>

      <main className="donation-main">
        <header className="donation-header">
          <h1>Add New Donation</h1>
          <p>
            Share what you no longer need. Someone else might need it.
          </p>
        </header>

        <form onSubmit={handleSubmit}>
          {submitMessage && (
            <p role="alert" className="donation-message">
              {submitMessage}
            </p>
          )}

          <section className="donation-card">
            <h2>Item Photos</h2>
            <p>Upload photos of the item you want to donate.</p>

            <label className="photo-upload">
              <Upload size={28} />
              <span>Click to upload photos</span>
              <small>PNG, JPG or JPEG</small>

              <input
                ref={photoInputRef}
                type="file"
                accept="image/png,image/jpeg"
                multiple
                onChange={handlePhotoChange}
                hidden
              />
            </label>

            <div className="photo-list">
              {photos.map((photo, index) => (
                <div className="photo-item" key={`${photo.name}-${index}`}>
                  <span>{photo.name}</span>
                  <button
                    type="button"
                    onClick={() => removePhoto(index)}
                    aria-label="Remove photo"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              ))}
            </div>
          </section>

          <section className="donation-card">
            <h2>Item Details</h2>

            <div className="donation-grid">
              <label>
                Item Name
                <input
                  name="itemName"
                  value={values.itemName}
                  onChange={handleChange}
                  placeholder="Enter item name"
                  required
                />
                {fieldErrors.itemName && <small>{fieldErrors.itemName}</small>}
              </label>

              <label>
                Category
                <select
                  name="category"
                  value={values.category}
                  onChange={handleChange}
                  required
                >
                  <option value="">Select category</option>
                  <option value="Books">Books</option>
                  <option value="Clothing">Clothing</option>
                  <option value="Furniture">Furniture</option>
                  <option value="Electronics">Electronics</option>
                  <option value="Household">Household items</option>
                  <option value="Other">Other</option>
                </select>
                {fieldErrors.category && <small>{fieldErrors.category}</small>}
              </label>

              <label>
                Condition
                <select
                  name="condition"
                  value={values.condition}
                  onChange={handleChange}
                  required
                >
                  <option value="">Select condition</option>
                  <option value="New">New</option>
                  <option value="Like New">Like New</option>
                  <option value="Good">Good</option>
                  <option value="Fair">Fair</option>
                </select>
                {fieldErrors.condition && <small>{fieldErrors.condition}</small>}
              </label>

              <label>
                Quantity
                <input
                  type="number"
                  name="quantity"
                  min="1"
                  value={values.quantity}
                  onChange={handleChange}
                  required
                />
                {fieldErrors.quantity && <small>{fieldErrors.quantity}</small>}
              </label>

              <label className="donation-full">
                Description
                <textarea
                  name="description"
                  value={values.description}
                  onChange={handleChange}
                  placeholder="Describe your item..."
                  rows="4"
                  required
                />
                {fieldErrors.description && <small>{fieldErrors.description}</small>}
              </label>

              <label className="donation-full">
                Availability
                <select
                  name="availability"
                  value={values.availability}
                  onChange={handleChange}
                >
                  <option>Available now</option>
                  <option>Available from a later date</option>
                </select>
              </label>
            </div>
          </section>

          <section className="donation-card">
            <h2>Donation Bundle</h2>

            <label className="bundle-toggle">
              <input
                type="checkbox"
                checked={bundleEnabled}
                onChange={(e) => setBundleEnabled(e.target.checked)}
              />
              Donate multiple items together as one bundle
            </label>

            {bundleEnabled && (
              <div className="bundle-content">
                <label>
                  Bundle Name
                  <input
                    name="bundleName"
                    value={values.bundleName}
                    onChange={handleChange}
                    placeholder="Enter bundle name"
                  />
                </label>

                {bundleItems.map((item, index) => (
                  <div className="bundle-row" key={index}>
                    <input
                      value={item.name}
                      onChange={(e) =>
                        updateBundleItem(index, "name", e.target.value)
                      }
                      placeholder="Item name"
                    />

                    <input
                      type="number"
                      min="1"
                      value={item.quantity}
                      onChange={(e) =>
                        updateBundleItem(index, "quantity", e.target.value)
                      }
                    />

                    <button
                      type="button"
                      onClick={() => removeBundleItem(index)}
                      aria-label="Remove bundle item"
                      disabled={bundleItems.length === 1}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                ))}

                <button
                  type="button"
                  className="add-bundle-button"
                  onClick={addBundleItem}
                >
                  <Plus size={16} /> Add Item
                </button>
              </div>
            )}
          </section>

          <section className="donation-card">
            <h2>Pickup & Contact Details</h2>

            <div className="donation-grid">
              {[
                ["contactName", "Contact Name"],
                ["phone", "Phone Number"],
                ["address", "Pickup Address"],
                ["landmark", "Landmark"],
                ["area", "Area"],
                ["city", "City"],
                ["state", "State"],
                ["pinCode", "PIN Code"],
              ].map(([name, label]) => (
                <label
                  key={name}
                  className={name === "address" ? "donation-full" : ""}
                >
                  {label}
                  <input
                    name={name}
                    value={values[name]}
                    onChange={handleChange}
                    required={[
                      "contactName",
                      "phone",
                      "address",
                      "city",
                      "state",
                      "pinCode",
                    ].includes(name)}
                  />
                  {fieldErrors[name] && <small>{fieldErrors[name]}</small>}
                </label>
              ))}
            </div>
          </section>

          <div className="donation-actions">
            <button
              type="button"
              className="donation-cancel"
              onClick={handleCancel}
              disabled={isSubmitting}
            >
              Cancel
            </button>

            <button
              type="submit"
              className="donation-submit"
              disabled={isSubmitting}
            >
              {isSubmitting ? "Submitting..." : "Submit Donation"}
            </button>
          </div>
        </form>
      </main>
    </div>
  );
}

export default AddDonation;
