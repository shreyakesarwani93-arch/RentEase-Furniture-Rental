import React, { useState, useEffect } from "react";
import "./App.css";
import {jsPDF } from "jspdf";

function App() {
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [sortOption, setSortOption] = useState("default");
  const [tenure, setTenure] = useState(1);
  const [showLogin, setShowLogin] = useState(false);
  const [showCart, setShowCart] = useState(false);
  const [formMode,setFormMode] = useState("register");
  const [selectedProduct,setSelectedProduct] = useState(null);
  const [loggedInUser,setLoggedInUser] = useState(null);
  const [myRequests,setMyRequests] = useState([]);
  const [showMyRequests,setShowMyRequests] = useState(false);
  const [showRentalHistory,setShowRentalHistory] = useState(false);
  const [showMaintenance, setShowMaintenance] = useState(false);
  const [maintenanceProduct, setMaintenanceProduct] = useState("");
  const [maintenanceIssue, setMaintenanceIssue] = useState("");
  const [maintenanceRequests, setMaintenanceRequests] = useState([]);
  const [myMaintenanceRequests, setMyMaintenanceRequests] = useState([]);
  const [showMyMaintenance, setShowMyMaintenance] = useState(false);
  const [showAdminPanel,setShowAdminPanel] = useState(false);
  const [allRequests,setAllRequests] = useState([]);
  const [isAdmin,setIsAdmin] = useState(false);
  const [showChangePassword,setShowChangePassword] = useState(false);
  const [adminUsername, setAdminUsername] = useState(""); 
  const [ cart, setCart] = useState([]);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewText, setReviewText] = useState("");
  const [productReviews, setProductReviews] = useState([]);
  const [myProductReviews, setMyProductReviews] = useState([]);
  const [showReviewProduct, setShowReviewProduct] = useState(null);
  const [showCheckout, setShowCheckout] = useState(false);
  const [checkoutTenure, setCheckoutTenure] = useState(1);
  const [productAvailability, setProductAvailability] = useState({});
  const [trackingHistory, setTrackingHistory] = useState({});
  const [trackingStatus, setTrackingStatus] = useState({});
  const [trackingMessage, setTrackingMessage] = useState({});

 
  useEffect(() => {
    const fetchProductAvailability = async () => {
      try {
        const response = await fetch (
          "https://rentease-backend-ptha.onrender.com/rental-products"
        );

        const data = await response.json();

        if (response.ok) {
          const availabilityMap = {};

          data.forEach((product) => {
            availabilityMap[product.id] = product.availability;
          });
          console.log("FINAL AVAILABILITY MAP:",availabilityMap);

          setProductAvailability(availabilityMap);
        }
      } catch (error) {
        console.error("Product availability error:",error);
      }
    };
    fetchProductAvailability();
  },[]);

 useEffect(() => {
  const fetchMyProductReviews = async () => {
    if (!loggedInUser?.mobile) {
      setMyProductReviews([]);
      return;
    }

    try {
      const token = sessionStorage.getItem("customerToken");

      if (!token) {
        setMyProductReviews([]);
        return;
      }

      const response = await fetch(
        "https://rentease-backend-ptha.onrender.com/my-product-reviews/" +
          encodeURIComponent(loggedInUser.mobile),
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        }
      );

      const data = await response.json();

      if (response.ok) {
        setMyProductReviews(data);
      } else {
        console.error("Could not fetch my reviews:", data.message);
      }
    } catch (error) {
      console.error("My reviews error:", error);
    }
  };

  fetchMyProductReviews();
}, [loggedInUser]);

   const fetchMyRequests = async (user = loggedInUser, openList = true) => {
  if (!user) return;

  try {
    const token = sessionStorage.getItem("customerToken");

    const response = await fetch(
      "https://rentease-backend-ptha.onrender.com/my-rental-requests/" + user.mobile,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    const data = await response.json();

    if (response.ok) {
      setMyRequests(data);

      if (openList) {
        setShowMyRequests(true);
      }
    } else {
      alert(data.message || "Could not load rental requests.");
    }
  } catch (error) {
    alert("Could not connect to backend.");
    console.error(error);
  }
}; 
// ================= MAINTENANCE REQUEST =================

const submitMaintenanceRequest = async () => {
  if (!maintenanceProduct || !maintenanceIssue.trim()) {
    alert("Please select a product and describe the issue.");
    return;
  }

  try {
    const token = sessionStorage.getItem("customerToken");

    const response = await fetch(
      "https://rentease-backend-ptha.onrender.com/maintenance-request",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          product_name: maintenanceProduct,
          issue_description: maintenanceIssue,
        }),
      }
    );

    const data = await response.json();
    alert(data.message);

    if (response.ok) {
      setMaintenanceProduct("");
      setMaintenanceIssue("");
      setShowMaintenance(false);
    }
  } catch (error) {
    console.error("Maintenance request error:", error);
    alert("Could not connect to backend.");
  }
};

 // ================= CUSTOMER: MY MAINTENANCE REQUESTS =================

const fetchMyMaintenanceRequests = async () => {
  try {
    const token = sessionStorage.getItem("customerToken");

    const response = await fetch(
      "https://rentease-backend-ptha.onrender.com/my-maintenance-requests",
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    const data = await response.json();

    if (response.ok) {
      setMyMaintenanceRequests(data);
    } else {
      alert(data.message || "Could not load maintenance requests.");
    }
  } catch (error) {
    console.error(error);
    alert("Could not connect to backend.");
  }
};
 
  const fetchRentalHistory = async () => {
  if (!loggedInUser) return;

  try {
    const token = sessionStorage.getItem("customerToken");

    const response = await fetch(
      "https://rentease-backend-ptha.onrender.com/my-rental-requests/" + loggedInUser.mobile,
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    const data = await response.json();

    if (response.ok) {
      setMyRequests(data);
      setShowRentalHistory(true);
      setShowMyRequests(false);
    } else {
      alert(data.message || "Could not load rental history.");
    }
  } catch (error) {
    alert("Could not connect to backend.");
    console.error(error);
  }
};
// ================= FETCH MAINTENANCE REQUESTS =================

const fetchMaintenanceRequests = async () => {
  try {
    const response = await fetch(
      "https://rentease-backend-ptha.onrender.com/admin/maintenance-requests",
      {
        headers: {
          Authorization: `Bearer ${sessionStorage.getItem("adminToken")}`,
        },
      }
    );

    const data = await response.json();

    if (response.ok) {
      setMaintenanceRequests(data);
    } else {
      alert(data.message || "Could not load maintenance requests.");
    }
  } catch (error) {
    console.error(error);
    alert("Could not connect to backend.");
  }
};

// ================= UPDATE MAINTENANCE REQUEST =================

const updateMaintenanceRequest = async (id, request_status, admin_remark) => {
  try {
    const response = await fetch(
      `https://rentease-backend-ptha.onrender.com/admin/maintenance-requests/${id}`,
      {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${sessionStorage.getItem("adminToken")}`,
        },
        body: JSON.stringify({
          request_status,
          admin_remark,
        }),
      }
    );

    const data = await response.json();
    alert(data.message);

    if (response.ok) {
      fetchMaintenanceRequests();
    }
  } catch (error) {
    console.error(error);
    alert("Could not connect to backend.");
  }
};

const productsList = [
  {
    id: 1,
    title: "Premium Comfort Sofa",
    category: "Furniture",
    availability: "Available for Rent",
    description:
      "A stylish and comfortable sofa designed to make your living room relaxing and welcoming.",
    price: "₹1,500 / month",
    monthlyPrice: 1500,
    securityDeposit: 3000,
    image:
      "https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=600&q=80",
    alertMsg: "Sofa selected!",
  },
  {
    id: 4,
    title: "Modern Dining Table",
    category: "Furniture",
    availability: "Available for Rent",
    description:
      "A modern dining table perfect for family meals and everyday dining.",
    price: "₹800 / month",
    monthlyPrice: 800,
    securityDeposit: 1600,
    image:
      "https://images.unsplash.com/photo-1577140917170-285929fb55b7?auto=format&fit=crop&w=600&q=80",
    alertMsg: "Dining Table selected!",
  },
  {
    id: 5,
    title: "Ergonomic Comfort Chair",
    category: "Furniture",
    availability: "Available for Rent",
    description:
      "A comfortable and stylish chair suitable for your home or office.",
    price: "₹300 / month",
    monthlyPrice: 300,
    securityDeposit: 600,
    image:
      "https://images.unsplash.com/photo-1503602642458-232111445657?auto=format&fit=crop&w=600&q=80",
    alertMsg: "Chair selected!",
  },
  {
    id: 6,
    title: "Luxury Comfort Bed",
    category: "Furniture",
    availability: "Available for Rent",
    description:
      "A beautiful and comfortable bed designed for a peaceful and relaxing sleep.",
    price: "₹1,000 / month",
    monthlyPrice: 1000,
    securityDeposit: 2000,
    image:
      "https://images.unsplash.com/photo-1505693416388-ac5ce068fe85?auto=format&fit=crop&w=600&q=80",
    alertMsg: "Bed selected!",
  },
  {
    id: 2,
    title: "Double Door Refrigerator",
    category: "Appliances",
    availability: "Available for Rent",
    description:
      "A spacious refrigerator that keeps your food fresh and your kitchen organised.",
    price: "₹1,200 / month",
    monthlyPrice: 1200,
    securityDeposit: 2500,
    image:
      "https://images.unsplash.com/photo-1536353284924-9220c464e262?auto=format&fit=crop&w=800&q=80",
    alertMsg: "Refrigerator selected!",
  },
  {
    id: 3,
    title: "Automatic Washing Machine",
    category: "Appliances",
    availability: "Available for Rent",
    description:
      "Make your daily laundry easier with this convenient washing machine.",
    price: "₹900 / month",
    monthlyPrice: 900,
    securityDeposit: 2000,
    image:
      "https://images.unsplash.com/photo-1626806787461-102c1bfaaea1?auto=format&fit=crop&w=600&q=80",
    alertMsg: "Washing Machine selected!",
  },
];
  // Exact Filter Logic: Jo type karoge wahi product filter hoga
  const filteredProducts = productsList.filter((product) => {
  const searchText = search.trim().toLowerCase();

  const matchesSearch =
    product.title.toLowerCase().includes(searchText) ||
    product.category.toLowerCase().includes(searchText) ||
    product.description.toLowerCase().includes(searchText);

  const matchesCategory =
    selectedCategory === "All" ||
    product.category === selectedCategory;

  return matchesSearch && matchesCategory;
});   
   const sortedProducts = [...filteredProducts].sort((a, b) => {
  if (sortOption === "lowToHigh") {
    return a.monthlyPrice - b.monthlyPrice;
  }

  if (sortOption === "highToLow") {
    return b.monthlyPrice - a.monthlyPrice;
  }

  return 0;
  });
   
  const addToCart = (product) => {
  setCart((previousCart) => {
    const existingProduct = previousCart.find(
      (item) => item.id === product.id
    );

    if (existingProduct) {
      return previousCart.map((item) =>
        item.id === product.id
          ? { ...item, quantity: item.quantity + 1 }
          : item
      );
    }

    return [...previousCart, { ...product, quantity: 1 }];
  });

  alert(product.title + " added to cart!");
};
const cartMonthlyTotal = cart.reduce(
  (total, item) => total + item.monthlyPrice * item.quantity,
  0
);

const cartDepositTotal = cart.reduce(
  (total, item) => total + item.securityDeposit * item.quantity,
  0
);

const cartGrandTotal = cartMonthlyTotal + cartDepositTotal;
const totalOrders = myRequests.length;

const pendingOrders = myRequests.filter(
  (request) => request.status?.trim().toLowerCase() === "pending"
).length;

const approvedOrders = myRequests.filter(
  (request) => request.status?.trim().toLowerCase() === "approved"
).length;

const cancelledOrders = myRequests.filter(
  (request) => request.status?.trim().toLowerCase() === "cancelled"
).length;
const rejectedOrders = myRequests.filter(
  (request) => request.status?.trim().toLowerCase() === "rejected"
).length;

const completedOrders = myRequests.filter(
  (request) => request.status?.trim().toLowerCase() === "completed"
).length;
const downloadInvoice = (request) => {
  const doc = new jsPDF();

  const totalAmount =
    Number(request.monthly_price) * Number(request.tenure) +
    Number(request.security_deposit);

  const orderId = `ORD-${String(request.id).padStart(3, "0")}`;

  doc.setFontSize(20);
  doc.text("RentEase - Rental Invoice", 20, 20);

  doc.setFontSize(12);
  doc.text(`Order ID: ${orderId}`, 20, 35);
  doc.text(`Customer Name: ${request.user_name || request.name || loggedInUser.name}`, 20, 45);
  doc.text(`Mobile Number: ${request.mobile}`, 20, 55);

  doc.text(`Product: ${request.product_name}`, 20, 70);
  doc.text(`Monthly Price: Rs. ${request.monthly_price}`, 20, 80);
  doc.text(`Duration: ${request.tenure} Month(s)`, 20, 90);
  doc.text(`Security Deposit: Rs. ${request.security_deposit}`, 20, 100);

  doc.setFontSize(14);
  doc.text(`Total Rental Amount: Rs. ${totalAmount.toFixed(2)}`, 20, 115);

  doc.setFontSize(12);
  doc.text(`Status: ${request.status}`, 20, 130);

  doc.text("Thank you for choosing RentEase!", 20, 150);

  doc.save(`RentEase-Invoice-${orderId}.pdf`);
};
const fetchProductReviews = async (productName) => {
  try {
    const response = await fetch(
      "https://rentease-backend-ptha.onrender.com/product-reviews/" +
        encodeURIComponent(productName)
    );

    const data = await response.json();

    if (response.ok) {
      setProductReviews(data);
    } else {
      alert(data.message || "Could not load reviews.");
    }
  } catch (error) {
    console.error("Fetch reviews error:", error);
  }
};

const submitProductReview = async (e) => {
  e.preventDefault();

  if (!loggedInUser) {
    alert("Please login before submitting a review.");
    return;
  }

  if (!showReviewProduct || !reviewText.trim()) {
    alert("Please write your review.");
    return;
  }

  try {
    const token = sessionStorage.getItem("customerToken");

    if (!token) {
      alert("Please login again before submitting a review.");
      return;
    }

    const response = await fetch(
      "https://rentease-backend-ptha.onrender.com/product-reviews",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          product_name: showReviewProduct.title,
          user_name: loggedInUser.name,
          user_mobile: loggedInUser.mobile,
          rating: reviewRating,
          review: reviewText.trim(),
        }),
      }
    );

    const data = await response.json();

    if (response.ok) {
      alert("Review submitted successfully!");
      setReviewText("");
      setReviewRating(5);
      await fetchProductReviews(showReviewProduct.title);
    } else {
      alert(data.message || "Could not submit review.");
    }
  } catch (error) {
    alert("Could not connect to backend.");
    console.error(error);
  }
};

// ================= FETCH ALL RENTAL REQUESTS =================

const fetchAllRequests = async () => {
  try {
    const token = sessionStorage.getItem("adminToken");

    const response = await fetch(
      "https://rentease-backend-ptha.onrender.com/admin/rental-requests",
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    const data = await response.json();

    if (response.ok) {
      setAllRequests(data);
      console.log("Admin Rental Requests:", data);
    } else {
      alert(data.message || "Could not load rental requests.");
    }
  } catch (error) {
    console.error("Fetch all requests error:", error);
    alert("Could not connect to backend.");
  }
};

const updateRequestStatus = async (requestId, newStatus) => {
  console.log("Status Update Called:", requestId, newStatus);

  try {
    const token = sessionStorage.getItem("adminToken");

    const response = await fetch(
      `https://rentease-backend-ptha.onrender.com/admin/rental-requests/${requestId}/status`,
      {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status: newStatus }),
      }
    );

    const data = await response.json();

    if (response.ok) {
      alert(data.message);
      fetchAllRequests();
    } else {
      alert(data.message || "Could not update status.");
    }
  } catch (error) {
    alert("Could not connect to backend.");
    console.error(error);
  }
};


const updateDeliveryPickup = async (requestId, deliveryStatus, actualDeliveryDate, pickupDate, pickupStatus) => {
  try {
    const token = sessionStorage.getItem("adminToken");

    if (!token) {
      alert("Please login as admin first.");
      return;
    }

    const response = await fetch(
      `https://rentease-backend-ptha.onrender.com/admin/rental-requests/${requestId}/delivery-pickup`,
      {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          delivery_status: deliveryStatus,
          actual_delivery_date: actualDeliveryDate || null,
          pickup_date: pickupDate || null,
          pickup_status: pickupStatus,
        }),
      }
    );

    const data = await response.json();

    if (response.ok) {
      alert(data.message);
      fetchAllRequests();
    } else {
      alert(data.message || "Could not update delivery and pickup details.");
    }
  } catch (error) {
    alert("Could not connect to backend.");
    console.error(error);
  }
};


  const updateProductAvailability = async (productId, newAvailability) => {
  try {
    const token = sessionStorage.getItem("adminToken");

    if (!token) {
      alert("Please login as admin first.");
      return;
    }

    const response = await fetch(
      `https://rentease-backend-ptha.onrender.com/admin/products/${productId}/availability`,
      {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          availability: newAvailability,
        }),
      }
    );

    const data = await response.json();

    if (response.ok) {
      setProductAvailability((previous) => ({
        ...previous,
        [productId]: newAvailability,
      }));

      alert(data.message);
    } else {
      alert(data.message || "Could not update availability.");
    }
  } catch (error) {
    console.error("Availability update error:", error);
    alert("Could not connect to backend.");
  }
};

// ================= ORDER TRACKING FUNCTIONS =================

// ADMIN: UPDATE ORDER TRACKING
const updateOrderTracking = async (requestId, status, message) => {
  try {
    const response = await fetch(
      `https://rentease-backend-ptha.onrender.com/admin/rental-requests/${requestId}/tracking`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${sessionStorage.getItem("adminToken")}`,
        },
        body: JSON.stringify({
          tracking_status: status,
          tracking_message: message,
        }),
      }
    );

    const data = await response.json();

    if (!response.ok) {
      alert(data.message || "Tracking update failed.");
      return;
    }

    alert("Order tracking updated successfully!");
  } catch (error) {
    console.error("Tracking update error:", error);
    alert("Server connection error.");
  }
};


// CUSTOMER: FETCH ORDER TRACKING
const fetchOrderTracking = async (requestId) => {
  try {
    const response = await fetch(
      `https://rentease-backend-ptha.onrender.com/rental-requests/${requestId}/tracking`,
      {
        headers: {
          Authorization: `Bearer ${sessionStorage.getItem("customerToken")}`,
        },
      }
    );

    const data = await response.json();

    if (!response.ok) {
      alert(data.message || "Could not fetch tracking.");
      return;
    }

    setTrackingHistory((previous) => ({
      ...previous,
      [requestId]: data,
    }));
  } catch (error) {
    console.error("Tracking fetch error:", error);
    alert("Server connection error.");
  }
};

  return (
   <div className="app">
  {/* Navigation Bar */}
  <nav className="navbar">
    <h2 className="logo">RentEase</h2>

    <div className="nav-links">
      <a href="#furniture">Furniture</a>
      <a href="#properties">Properties</a>
      <a href="#about">About</a>
      <a href="#contact">Contact</a>
    </div>
    <button
  className="login-btn"
  onClick={() => {
    setShowCart(true);
    setShowMyRequests(false);
    setShowRentalHistory(false);
  }}
>
  Cart 🛒 ({cart.length})
</button>

    {loggedInUser && (
      <>
        <button
          className="login-btn"
          onClick={fetchMyRequests}
        >
          My Rental Requests
        </button>

        <button
          className="login-btn"
          onClick={fetchRentalHistory}
        >
          Rental History
        </button>
      </>
    )}

    <button
      className="login-btn"
      onClick={() => {
        setIsAdmin(false);
        setShowAdminPanel(true);
      }}
    >
      Admin Panel
    </button>
    {loggedInUser ? (
        <div>
          <span>Welcome, {loggedInUser.name}</span>
               <button
          className="login-btn"
          onClick={() => {
            sessionStorage.removeItem("customerToken");
            setLoggedInUser(null);
            setMyRequests([]);
            setMyProductReviews([]);
          }}
        >
          Logout
        </button>
        </div>
       ) : (
       <button
          className="login-btn"
          onClick={() => {
            setFormMode("login");
            setShowLogin(true);
          }}
        > 
        Login
        </button>
        )} 
       
      </nav>
      {loggedInUser && (
  <section className="rental-requests">
    <h2>My Dashboard</h2>

    <div className="dashboard-cards">
      <div className="request-card">
        <h3>Total Orders</h3>
        <h2>{totalOrders}</h2>
      </div>

      <div className="request-card">
        <h3>Pending</h3>
        <h2>{pendingOrders}</h2>
      </div>

      <div className="request-card">
        <h3>Approved</h3>
        <h2>{approvedOrders}</h2>
      </div>

      <div className="request-card">
        <h3>Cancelled</h3>
        <h2>{cancelledOrders}</h2>
      </div>
      <div className="request-card">
  <h3>Rejected</h3>
  <h2>{rejectedOrders}</h2>
</div>

<div className="request-card">
  <h3>Completed</h3>
  <h2>{completedOrders}</h2>
</div>
<div className="request-card">
  <h3>Total Reviews</h3>
  <h2>{myProductReviews.length}</h2>
</div>

<div className="request-card">
  <h3>Average Rating</h3>
  <h2>
    {myProductReviews.length > 0
      ? (
          myProductReviews.reduce(
            (total, item) => total + Number(item.rating),
            0
          ) / myProductReviews.length
        ).toFixed(1) + " ⭐"
      : "0 ⭐"}
  </h2>
</div>

<div className="request-card">
  <h3>My Reviews</h3>
  <h2>{myProductReviews.length}</h2>
</div>
    </div>
    <h2>Recent Rental Orders</h2>

    <div className="recent-orders">
      {myRequests.length > 0 ? (
        [...myRequests]
          .sort((a, b) => b.id - a.id)
          .slice(0, 5)
          .map((request) => (
            <div className="request-card" key={request.id}>
              <h3>{request.product_name}</h3>
              <p className="order-id">
                Order ID:
                ORD-{String(request.id).padStart(3,"0")}
              </p>
              <div className="customer-details">
                <h4>Customer Details</h4>
              <p>Customer Name: {request.user_name || request.name || loggedInUser.name}</p>
              <p>Mobile Number: {request.mobile}</p>
              </div>
              <div className="rental-info">
                <h4>Rental Information</h4>

              <p>Monthly Price: ₹{request.monthly_price}</p>
              <p>
                Order Date: {request.created_at ? new
                Date(request.created_at).toLocaleDateString("en-IN")
                : "Not Available"}
              </p>
              <p>
                 Duration: {request.tenure}
                 {Number(request.tenure) === 1 ? "Month" : "Months"}
                 </p> 
              <p>Security Deposite: ₹{request.security_deposit}</p>
              <p>
                Total Rental Amount: ₹
                {(
                  Number(request.monthly_price) * 
                  Number(request.tenure) +
                  Number(request.security_deposit)
                ).toFixed(2)}
              </p>
              </div>
               <p className={`order-status ${String(request.status).trim().toLowerCase()}`}>
                 Status: {request.status}
               </p>
               <div className="order-summary">
                <h4>Order Summary</h4>
                <p>Order ID:
                  ORD-{String(request.id).padStart(3,"0")}
                </p>
                <p>Customer: {request.user_name || request.name || loggedInUser.name}</p>
                <p>Product: {request.product_name}</p>
                <p>
                  Total Amount:  ₹
                  {(Number(request.monthly_price) *
                  Number(request.tenure) +
                Number(request.security_deposit)).toFixed(2)}
                </p>
                
                <p>Status: {request.status}</p>

                <button
                 className="download-invoice-btn"
                 onClick={() =>
                  downloadInvoice(request)}
                  >
                    Download Invoice PDF
                  </button>
                </div>
            </div>
          ))
      ) : (
        <p>No rental orders found.</p>
      )}
    </div>
    <h2>My Product Reviews</h2>

<div className="recent-orders">
  {myProductReviews.length > 0 ? (
    myProductReviews.map((item) => (
      <div className="request-card" key={item.id}>
        <h3>{item.product_name}</h3>

        <p>{"⭐".repeat(Number(item.rating))}</p>

        <p>{item.review}</p>

        <p>
          Reviewed on:{" "}
          {item.created_at
            ? new Date(item.created_at).toLocaleDateString("en-IN")
            : "Not Available"}
        </p>
      </div>
    ))
  ) : (
    <p>You have not submitted any reviews yet.</p>
  )}
</div>
  </section>
)}

      {showCart && (
  <section className="rental-requests">
    <h2>My Shopping Cart 🛒</h2>

    {cart.length === 0 ? (
      <p>Your cart is empty.</p>
    ) : (
      cart.map((item) => (
        <div className="request-card" key={item.id}>
          <h3>{item.title}</h3>
          <p>Price: {item.price}</p>
          <p>Security Deposit: ₹{item.securityDeposit}</p>
           <p>Quantity: {item.quantity}</p>

<button
  onClick={() =>
    setCart(
      cart.map((product) =>
        product.id === item.id
          ? { ...product, quantity: product.quantity + 1 }
          : product
      )
    )
  }
>
  + 
</button>

<button
  disabled={item.quantity === 1}
  onClick={() =>
    setCart(
      cart.map((product) =>
        product.id === item.id
          ? { ...product, quantity: product.quantity - 1 }
          : product
      )
    )
  }
>
  -
</button>

          <button
            onClick={() =>
              setCart(cart.filter((product) => product.id !== item.id))
            }
          >
            Remove
          </button>
        </div>
      ))
    )}
 
    <div className="request-card">
  <h3>Cart Summary</h3>

  <p>Monthly Rent Total: ₹{cartMonthlyTotal}</p>

  <p>Security Deposit Total: ₹{cartDepositTotal}</p>

  <h2>Grand Total: ₹{cartGrandTotal}</h2>
    <button
  onClick={() => {
    if (!loggedInUser) {
      alert("Please login before checkout!");
      setFormMode("login");
      setShowLogin(true);
      return;
    }

    setShowCheckout(true);
    setShowCart(false);
  }}
>
  Proceed to Checkout
</button>
</div>
    <button onClick={() => setShowCart(false)}>
      Close Cart
    </button>
  </section>
)}
  {showCheckout && (
  <section className="rental-requests">
    <h2>Checkout Details</h2>
     <form
  onSubmit={async (e) => {
    e.preventDefault();

    if (cart.length === 0) {
      alert("Your cart is empty!");
      return;
    }

    try {
      
const token = sessionStorage.getItem("customerToken");

if (!token) {
  alert("Please login before checkout!");
  return;
}

for (const item of cart) {
  const totalAmount =
    item.monthlyPrice * checkoutTenure * item.quantity +
    item.securityDeposit * item.quantity;

  const response = await fetch(
    "https://rentease-backend-ptha.onrender.com/rental-request",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        name: loggedInUser.name,
        mobile: loggedInUser.mobile,
        product_name: item.title,
        monthly_price: item.monthlyPrice * item.quantity,
        security_deposit: item.securityDeposit * item.quantity,
        tenure: checkoutTenure,
        total_amount: totalAmount,
        payment_method: e.target.payment_method.value,
      }),
    }
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message);
  }
}

      alert("All rental orders submitted successfully!");

      setCart([]);
      setShowCheckout(false);

    } catch (error) {
      alert("Order failed: " + error.message);
      console.error(error);
    }
  }}
>

      <label>Customer Name</label>
      <input
        type="text"
        value={loggedInUser?.name || ""}
        readOnly
      />

      <label>Mobile Number</label>
      <input
        type="text"
        value={loggedInUser?.mobile || ""}
        readOnly
      />

      <label>Rental Duration</label>

      <label>Select Payment Method</label>
      <select name="payment_method" required defaultValue="">
      <option value="" disabled>Select Payment Method</option>
      <option value="COD">Cash on Delivery</option>
      <option value="UPI_DEMO">UPI (Demo Payment)</option>
       <option value="CARD_DEMO">Debit/Credit Card (Demo Payment)</option>
       </select>

      <select
        value={checkoutTenure}
        onChange={(e) =>
          setCheckoutTenure(Number(e.target.value))
        }
      >
        <option value={1}>1 Month</option>
        <option value={3}>3 Months</option>
        <option value={6}>6 Months</option>
        <option value={12}>12 Months</option>
      </select>

      <h3>Monthly Rent: ₹{cartMonthlyTotal * checkoutTenure}</h3>
      <h3>Security Deposit: ₹{cartDepositTotal}</h3>
      <h2>
        Total Amount: ₹
        {cartMonthlyTotal * checkoutTenure + cartDepositTotal}
      </h2>

      <button type="submit">Place Rental Order</button>

      <button
        type="button"
        onClick={() => setShowCheckout(false)}
      >
        Cancel
      </button>
    </form>
  </section>
)}

      {showAdminPanel && isAdmin && (
  <section className="rental-requests">
    <h2>Admin Panel - All Rental Requests</h2>
    <button
     type="button"
     onClick={() => setShowChangePassword(true)}
     >
      Change Admin Password
     </button>

     <h3>Manage Product Availability</h3>

{productsList.map((product) => (
  <div className="request-card" key={product.id}>
    <h3>{product.title}</h3>

    <p>
      Current Availability:{" "}
      {productAvailability[product.id] || "Available"}
    </p>

    <label>Change Availability: </label>

    <select
      value={productAvailability[product.id] || "Available"}
      onChange={(e) =>
        updateProductAvailability(product.id, e.target.value)
      }
      style={{
        padding: "8px",
        margin: "8px",
        border: "1px solid #999",
        borderRadius: "5px",
        backgroundColor: "white",
        color: "black",
      }}
    >
      <option value="Available">Available</option>
      <option value="Unavailable">Unavailable</option>
    </select>
  </div>
))}

 {/* ================= MAINTENANCE SUPPORT MANAGEMENT ================= */}

<h3>Maintenance Support Requests</h3>

<button
  type="button"
  onClick={fetchMaintenanceRequests}
>
  View Maintenance Requests
</button>

{maintenanceRequests.length === 0 ? (
  <p>No maintenance requests found.</p>
) : (
  maintenanceRequests.map((request) => (
    <div className="request-card" key={request.id}>
      <h3>{request.product_name}</h3>

      <p>Customer: {request.user_name}</p>
      <p>Mobile: {request.mobile}</p>
      <p>Issue: {request.issue_description}</p>
      <p>Requested On: {new Date(request.created_at).toLocaleDateString()}</p>

      <label>Request Status:</label>

      <select
        id={`maintenance-status-${request.id}`}
        defaultValue={request.request_status || "Pending"}
      >
        <option value="Pending">Pending</option>
        <option value="In Progress">In Progress</option>
        <option value="Resolved">Resolved</option>
        <option value="Rejected">Rejected</option>
      </select>

      <br /><br />

      <label>Admin Remark:</label>

      <textarea
        id={`maintenance-remark-${request.id}`}
        defaultValue={request.admin_remark || ""}
        placeholder="Enter admin remark"
      />

      <br />

      <button
        type="button"
        onClick={() =>
          updateMaintenanceRequest(
            request.id,
            document.getElementById(`maintenance-status-${request.id}`).value,
            document.getElementById(`maintenance-remark-${request.id}`).value
          )
        }
      >
        Update Maintenance Request
      </button>
    </div>
  ))
)}

    {allRequests.length === 0 ? (
      <p>No rental requests found.</p>
    ) : (
      allRequests.map((request) => (
        <div className="request-card" key={request.id}>
          <h3>{request.product_name}</h3>
          <p>Customer: {request.user_name}</p>
          <p>Mobile: {request.mobile}</p>
          <p>Monthly Price: ₹{request.monthly_price}</p>
          <p> Rental Duration: {request.tenure} Months</p>
          <p>Security Deposit: ₹{request.security_deposit}</p>
          <h3>Total Amount: ₹{request.total_amount}</h3>

        <p>
            Payment Method: {request.payment_method || "Not Available"}
        </p>

       <p>
           Payment Status: {request.payment_status || "Pending"}
      </p>

      <p>
          Delivery Date:{" "}
          {request.delivery_date
          ? new Date(request.delivery_date).toLocaleDateString("en-IN")
            : "Not Available"}
      </p>

       <p>
           Delivery Address: {request.delivery_address || "Not Available"}
      </p>

         <div>
            <label>Status: </label>
          <select
             value={request.status}
            style={{
              padding: "8px",
              margin: "8px",
              border: "1px solid #999",
              borderRadius: "5px",
              backgroundColor: "white",
              color: "black",
            }}
              onChange={(e) =>
                  updateRequestStatus(request.id, e.target.value)
            }
          >
                  <option value="Pending">Pending</option>
                  <option value="Approved">Approved</option>
                  <option value="Rejected">Rejected</option>
                  <option value="Completed">Completed</option>
            </select>
          </div>
                    {/* ORDER TRACKING UPDATE */}
          <div style={{
            marginTop: "15px",
            padding: "15px",
            border: "1px solid #ddd",
            borderRadius: "8px"
          }}>
            <h3>Order Tracking Update</h3>

            <select
              value={trackingStatus[request.id] || "Order Placed"}
              onChange={(e) =>
                setTrackingStatus((prev) => ({
                  ...prev,
                  [request.id]: e.target.value
                }))
              }
              style={{ padding: "8px", width: "100%", marginBottom: "10px" }}
            >
              <option value="Order Placed">Order Placed</option>
              <option value="Approved">Approved</option>
              <option value="Delivery Scheduled">Delivery Scheduled</option>
              <option value="Out for Delivery">Out for Delivery</option>
              <option value="Delivered">Delivered</option>
              <option value="Pickup Scheduled">Pickup Scheduled</option>
              <option value="Picked Up">Picked Up</option>
              <option value="Rental Completed">Rental Completed</option>
              <option value="Cancelled">Cancelled</option>
            </select>

            <textarea
              placeholder="Enter tracking message..."
              value={trackingMessage[request.id] || ""}
              onChange={(e) =>
                setTrackingMessage((prev) => ({
                  ...prev,
                  [request.id]: e.target.value
                }))
              }
              style={{ padding: "8px", width: "100%", marginBottom: "10px" }}
            />

            <button
              onClick={() =>
                updateOrderTracking(
                  request.id,
                  trackingStatus[request.id] || "Order Placed",
                  trackingMessage[request.id] || ""
                )
              }
            >
              Update Tracking
            </button>
          </div>
          <p>
            Requested on:{" "}
            {new Date(request.created_at).toLocaleDateString()}
          </p>
        </div>
      ))
    )}

    <button
      type="button"
      onClick={() => setShowAdminPanel(false)}
    >
      Close Admin Panel
    </button>
  </section>
)}
{showChangePassword && isAdmin && (
  <section className="login-form">
    <h2>Change Admin Password</h2>

    <form
      onSubmit={async (e) => {
        e.preventDefault();

        const formData = new FormData(e.currentTarget);

       const passwordData = {
        currentPassword: formData.get("currentPassword"),
        newPassword: formData.get("newPassword"),
        confirmPassword: formData.get("confirmPassword"),
      };


        if (
          passwordData.newPassword !==
          passwordData.confirmPassword
        ) {
          alert("New passwords do not match.");
          return;
        }

        try {
          const response = await fetch(
            "https://rentease-backend-ptha.onrender.com/admin/change-password",
            {
              method: "PUT",
              headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${sessionStorage.getItem("adminToken")}`,
              },
              body: JSON.stringify(passwordData),
            }
          );

          const data = await response.json();
          alert(data.message);

          if (response.ok) {
            e.target.reset();
            setShowChangePassword(false);
          }
        } catch (error) {
          alert("Could not connect to backend.");
          console.error(error);
        }
      }}
    >
      <input
        type="password"
        name="currentPassword"
        placeholder="Current password"
        required
      />

      <input
        type="password"
        name="newPassword"
        placeholder="New password (minimum 6 characters)"
        minLength={6}
        required
      />

      <input
        type="password"
        name="confirmPassword"
        placeholder="Confirm new password"
        minLength={6}
        required
      />

      <button type="submit">Update Password</button>

      <button
        type="button"
        onClick={() => setShowChangePassword(false)}
      >
        Cancel
      </button>
    </form>
  </section>
)}

{!isAdmin && loggedInUser && (
  <button
    type="button"
    onClick={() => setShowMaintenance(true)}
  >
    Maintenance Support
  </button>
)}
{!isAdmin && loggedInUser && (
  <button
    type="button"
    onClick={() => {
      fetchMyMaintenanceRequests();
      setShowMyMaintenance(true);
    }}
  >
    My Maintenance Requests
  </button>
)}

{showMaintenance && !isAdmin && (
  <section className="login-form">
    <h2>Maintenance Support</h2>

    <form
      onSubmit={(e) => {
        e.preventDefault();
        submitMaintenanceRequest();
      }}
    >
      <label>Select Product:</label>

      <input
        type="text"
        value={maintenanceProduct}
        onChange={(e) => setMaintenanceProduct(e.target.value)}
        placeholder="Enter rented product name"
        required
      />

      <label>Describe Your Issue:</label>

      <textarea
        value={maintenanceIssue}
        onChange={(e) => setMaintenanceIssue(e.target.value)}
        placeholder="Describe the problem with your rented product"
        required
      />

      <button type="submit">
        Submit Maintenance Request
      </button>

      <button
        type="button"
        onClick={() => setShowMaintenance(false)}
      >
        Close
      </button>
    </form>
  </section>
)}

{/* ================= MY MAINTENANCE REQUESTS ================= */}

{showMyMaintenance && !isAdmin && (
  <section className="rental-requests">
    <h2>My Maintenance Requests</h2>

    {myMaintenanceRequests.length === 0 ? (
      <p>No maintenance requests found.</p>
    ) : (
      myMaintenanceRequests.map((request) => (
        <div className="request-card" key={request.id}>
          <h3>{request.product_name}</h3>

          <p>Issue: {request.issue_description}</p>

          <p>
            Requested On:{" "}
            {new Date(request.created_at).toLocaleDateString("en-IN")}
          </p>

          <p>
            Request Status: <strong>{request.request_status}</strong>
          </p>

          <p>
            Admin Remark: {request.admin_remark || "No remark yet"}
          </p>
        </div>
      ))
    )}

    <button
      type="button"
      onClick={() => setShowMyMaintenance(false)}
    >
      Close
    </button>
  </section>
)}

       {showMyRequests && (
  <section className="rental-requests">
    <h2>My Rental Requests</h2>
    
    
    {myRequests.length === 0 ? (

      <p>No rental requests found.</p>
    ) : (
      myRequests.filter((request) =>  request.status !=="Completed").map((request) => (
        <div className="request-card" key={request.id}>
  <h3>{request.product_name}</h3>
  <p>Monthly Price: ₹{request.monthly_price}</p>
  <p>Payment Method: {request.payment_method || "Not Available"}</p>

<p>Payment Status: {request.payment_status || "Pending"}</p>
<p>
  Delivery Date:{" "}
  {request.delivery_date
    ? new Date(request.delivery_date).toLocaleDateString("en-IN")
    : "Not Available"}
</p>

<p>
  Delivery Address: {request.delivery_address || "Not Available"}
</p>


<p>
  Delivery Status: {request.delivery_status || "Not Scheduled"}
</p>

<p>
  Actual Delivery Date:{" "}
  {request.actual_delivery_date
    ? String(request.actual_delivery_date).slice(0, 10)
    : "Not Available"}
</p>

<p>
  Pickup Date:{" "}
  {request.pickup_date
    ? String(request.pickup_date).slice(0, 10)
    : "Not Scheduled"}
</p>

<p>
  Pickup Status: {request.pickup_status || "Pending"}
</p>



  <p className={`order-status ${String(request.status).trim().toLowerCase()}`}>
  Status: {request.status}
</p>
  <p>
    Requested on:{" "}
    {new Date(request.created_at).toLocaleDateString()}
  </p>
    {/* VIEW ORDER TRACKING */}
  <div style={{
    marginTop: "15px",
    padding: "12px",
    border: "1px solid #ddd",
    borderRadius: "8px"
  }}>
    <button
      type="button"
      onClick={() => fetchOrderTracking(request.id)}
    >
      View Order Tracking
    </button>

    {trackingHistory[request.id] && (
      <div style={{ marginTop: "12px" }}>
        <h3>Order Tracking History</h3>

        {trackingHistory[request.id].length === 0 ? (
          <p>No tracking updates available yet.</p>
        ) : (
          trackingHistory[request.id].map((item) => (
            <div
              key={item.id}
              style={{
                padding: "10px",
                marginBottom: "10px",
                borderLeft: "3px solid #4CAF50",
                backgroundColor: "#f5f5f5"
              }}
            >
              <strong>{item.tracking_status}</strong>
              <p>{item.tracking_message}</p>
              <small>
                {new Date(item.updated_at).toLocaleString("en-IN")}
              </small>
            </div>
          ))
        )}
      </div>
    )}
  </div>

  {String(request.status).trim().toLowerCase() === "pending" && (
    <button
      type="button"
      onClick={async () => {
        if (!window.confirm("Are you sure you want to cancel?")) return;

        try {
  const response = await fetch(
    `https://rentease-backend-ptha.onrender.com/cancel-rental-request/${request.id}`,
    {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${sessionStorage.getItem("customerToken")}`,
      },
    }
  );

  const data = await response.json();
  alert(data.message);

  if (response.ok) {
    fetchMyRequests();
  }
} catch (error) {
  alert("Could not connect to backend.");
}
      }}
    >
      Cancel Rental
    </button>
  )}
</div>
             ))
    )}

    <button
      type="button"
      onClick={() => setShowMyRequests(false)}
    >
      Close
    </button>
  </section>
)}
{showRentalHistory && (
  <section className="rental-requests">
    <h2>Rental History</h2>

    {myRequests.filter(
      (request) => request.status === "Completed"
    ).length === 0 ? (

      <p>No completed rentals found.</p>
    ) : (
      myRequests
        .filter((request) => request.status === "Completed")
        .map((request) => (
         <div className="request-card" key={request.id}>
  <h3>{request.product_name}</h3>
  <p>Monthly Price: ₹{request.monthly_price}</p>
  <p>Status: {request.status}</p>
  <p>
    Requested on:{" "}
    {new Date(request.created_at).toLocaleDateString()}
  </p>
 
  {request.status === "Pending" && (
    <button
      type="button"
      onClick={async () => {
        const confirmCancel = window.confirm(
          "Are you sure you want to cancel this rental request?"
        );

        if (!confirmCancel) return;

        try {
          const response = await fetch(
            `https://rentease-backend-ptha.onrender.com/cancel-rental-request/${request.id}`,
            {
              method: "PUT",
              headers: {
                "Content-Type": "application/json",
              },
              body: JSON.stringify({
                mobile: loggedInUser.mobile,
              }),
            }
          );

          const data = await response.json();
          alert(data.message);

          if (response.ok) {
            fetchMyRequests();
          }
        } catch (error) {
          alert("Could not connect to backend.");
          console.error(error);
        }
      }}
    >
      Cancel Rental
    </button>
  )}
</div>
        ))
    )}

    <button
      type="button"
      onClick={() => setShowRentalHistory(false)}
    >
      Close
    </button>
  </section>
)}
{showAdminPanel && !isAdmin && (
  <section className="login-form">
    <h2>Admin Login</h2>

    <form
      onSubmit={async (e) => {
        e.preventDefault();

        const formData = new FormData(e.currentTarget);

        const adminData = {
          username: formData.get("username"),
          password: formData.get("password"),
        };

        try {
          const response = await fetch(
            "https://rentease-backend-ptha.onrender.com/admin/login",
            {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
              },
              body: JSON.stringify(adminData),
            }
          );

          const data = await response.json();
          alert(data.message);

          if (response.ok) {
            sessionStorage.setItem("adminToken",data.token);

            setAdminUsername(adminData.username);
            setIsAdmin(true);
            fetchAllRequests();
          }
        } catch (error) {
          alert("Could not connect to backend.");
          console.error(error);
        }
      }}
    >
      <input
        type="text"
        name="username"
        placeholder="Admin username"
        required
      />

      <input
        type="password"
        name="password"
        placeholder="Admin password"
        required
      />

      <button type="submit">Admin Login</button>

      <button
        type="button"
        onClick={() => setShowAdminPanel(false)}
      >
        Cancel
      </button>
    </form>
  </section>
)}
      {showLogin && (
  <section className="login-form">
    <h2>{formMode === "login" ? "Login" : "Register"}</h2>

<div className="form-tabs">
  <button
    type="button"
    onClick={() => setFormMode("login")}
  >
    Login
  </button>

  <button
    type="button"
    onClick={() => setFormMode("register")}
  >
    Register
  </button>
</div>

    <form
  onSubmit={async (e) => {
    e.preventDefault();

    const formData = new FormData(e.currentTarget);

    const userData = {
      name: formData.get("name"),
      mobile: formData.get("mobile"),
      password: formData.get("password"),
    };
    console.log("Register fields:",{
      hasName: !!userData.name,
      hasMobile: !!userData.mobile,
      hasPassword: !!userData.password,  
    });

    try {
      const endpoint = formMode === "register" ? "/register" : "/login";

      const response = await fetch("https://rentease-backend-ptha.onrender.com" + endpoint, {
        method: "POST",
        headers: {
              "Content-Type": "application/json",
  },
  body: JSON.stringify(userData),
});

      const data = await response.json();
      alert(data.message);

      if (response.ok) {
        if (formMode === "login") {
          sessionStorage.setItem("customerToken",data.token);
          setLoggedInUser(data.user);
          await fetchMyRequests(data.user,false);


          
        }
        e.target.reset();
        setShowLogin(false);
      }
    } catch (error) {
      alert("Error: " + error.message);
      console.error(error);
    }
  }}
>
  {formMode === "register" && (
      <input
        type="text"
        name="name"
        placeholder="Enter your full name"
        required
      />
  )}  

      <input
        type="tel"
        name="mobile"
        placeholder="Enter your 10-digit mobile number"
        pattern="[0-9]{10}"
        maxLength={10}
        required
      />

      <input
        type="password"
        name="password"
        placeholder="Create a password"
        minLength={6}
        required
      />

      <button type="submit">
        {formMode === "register" ? "Register" : "Login"}
      </button>

      <button
        type="button"
        onClick={() => setShowLogin(false)}
      >
        Close
      </button>
    </form>
  </section>
)}

      {/* Hero Section */}
      <section className="hero" id="furniture">
        <div className="hero-content">
          <p className="tagline">YOUR HOME, YOUR WAY</p>

          <h1>
            Rent Furniture <span>& Appliances Easily</span>
          </h1>

          <p className="description">
            Rent quality furniture and home appliances at affordable prices.
          </p>

          <div className="search-box">
            <input
              type="text"
              placeholder="Search sofa, refrigerator, washing machine..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <button
              onClick={() =>
                document
                  .getElementById("properties")
                  ?.scrollIntoView({ behavior: "smooth" })
              }
            >
              Search Products
            </button>
          </div>
        </div>
      </section>

      {/* Properties Section */}
      <section className="properties" id="properties">
        <p className="tagline">EXPLORE RENTALS</p>
        <h2>Popular Rental Products</h2>
    <div className="sort-container">
        <label>Sort By: </label>

    <select
      value={sortOption}
      onChange={(e) => setSortOption(e.target.value)}
    >
      <option value="default">Default</option>
      <option value="lowToHigh">Price: Low to High</option>
      <option value="highToLow">Price: High to Low</option>
     </select>
      </div>
        <div className="category-filters">
  <button
    className={selectedCategory === "All" ? "active" : ""}
    onClick={() => setSelectedCategory("All")}
  >
    All
  </button>

  <button
    className={selectedCategory === "Furniture" ? "active" : ""}
    onClick={() => setSelectedCategory("Furniture")}
  >
    Furniture
  </button>

  <button
    className={selectedCategory === "Appliances" ? "active" : ""}
    onClick={() => setSelectedCategory("Appliances")}
  >
    Appliances
  </button>
</div>

        <input
          type="text"
          placeholder="Search sofa, refrigerator, washing machine..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        <p className="section-text">
          Search furniture and appliances available for rent.
        </p>

    {/* Furniture Section */}
{sortedProducts.some((p) => p.category === "Furniture") && (
  <div className="shop-category-section">
    <div className="shop-category-heading">
      <h2>🛋️ Furniture Collection</h2>
      <p>Comfortable furniture for your beautiful home.</p>
    </div>

    <div className="property-list">
      {sortedProducts
        .filter((product) => product.category === "Furniture")
        .map((product) => (
          <div className="property-card" key={product.id}>
            <div className="property-image">
              <img src={product.image} alt={product.title} />
              <span className="product-category">{product.category}</span>
            </div>

            <div className="property-info">
              <h3>{product.title}</h3>
              <span className="availability-status">
                {productAvailability[product.id] === "Unavailable"
                ? "Unavailable for Rent"
                : "Available for Rent"}
              </span>
              <p>{product.description}</p>

              <div className="product-rent">
                <h4>{product.price}</h4>
                <span>Monthly Rental</span>
              </div>

              <div className="product-deposit">
                <span>Security Deposit</span>
                <strong>₹{product.securityDeposit}</strong>
              </div>

              <div className="product-actions">
                <button type="button" 
                 disabled={productAvailability[product.id] === "Unavailable"}
                onClick={() =>
                  setSelectedProduct(product)}
                  >
                    Rent Now
                  </button>
                <button type="button"

                disabled={productAvailability[product.id] === "Unavailable"}
                 onClick={() => addToCart(product)}
                 >
                  Add to Cart 🛒
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowReviewProduct(product);
                    fetchProductReviews(product.title);
                  }}
                >
                  ⭐ Write a Review
                </button>
              </div>
            </div>
          </div>
        ))}
    </div>
  </div>
)}

{/* Appliances Section */}
{sortedProducts.some((p) => p.category === "Appliances") && (
  <div className="shop-category-section">
    <div className="shop-category-heading">
      <h2>🏠 Home Appliances</h2>
      <p>Essential appliances to make your daily life easier.</p>
    </div>

    <div className="property-list">
      {sortedProducts
        .filter((product) => product.category === "Appliances")
        .map((product) => (
          <div className="property-card" key={product.id}>
            <div className="property-image">
              <img src={product.image} alt={product.title} />
              <span className="product-category">{product.category}</span>
            </div>

            <div className="property-info">
              <h3>{product.title}</h3>
              <span className="availability-status">
                {productAvailability[product.id] === "Unavailable"
                ? "Unavailable for Rent"
                 : "Available for Rent"}
              </span>
              <p>{product.description}</p>

              <div className="product-rent">
                <h4>{product.price}</h4>
                <span>Monthly Rental</span>
              </div>

              <div className="product-deposit">
                <span>Security Deposit</span>
                <strong>₹{product.securityDeposit}</strong>
              </div>

              <div className="product-actions">
                <button type="button"
                disabled={productAvailability[product.id] === "Unavailable"}
                onClick={() =>
                  setSelectedProduct(product)}
                  >
                  Rent Now
                </button>
                <button type="button" 
                disabled={productAvailability[product.id] === "Unavailable"}
                  onClick={() => addToCart(product)}
                  >
                  Add to Cart 🛒
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowReviewProduct(product);
                    fetchProductReviews(product.title);
                  }}
                >
                  ⭐ Write a Review
                </button>
              </div>
            </div>
          </div>
        ))}
    </div>
  </div>
)}

{sortedProducts.length === 0 && (
  <p className="no-products">
    Aapke search ke mutabiq koi product nahi mila.
  </p>
)}
      </section>
     {showReviewProduct && (
  <div className="review-modal">
    <div className="review-box">
      <button
        type="button"
        onClick={() => setShowReviewProduct(null)}
      >
        ✕
      </button>

      <h2>Reviews: {showReviewProduct.title}</h2>

      <form onSubmit={submitProductReview}>
        <label>Your Rating</label>

        <select
          value={reviewRating}
          onChange={(e) =>
            setReviewRating(Number(e.target.value))
          }
        >
          <option value={5}>⭐⭐⭐⭐⭐ - Excellent</option>
          <option value={4}>⭐⭐⭐⭐ - Very Good</option>
          <option value={3}>⭐⭐⭐ - Good</option>
          <option value={2}>⭐⭐ - Average</option>
          <option value={1}>⭐ - Poor</option>
        </select>

        <label>Write Your Review</label>

        <textarea
          value={reviewText}
          onChange={(e) => setReviewText(e.target.value)}
          placeholder="Share your experience..."
          required
        />

        <button type="submit">
          Submit Review
        </button>
      </form>
      
      {productReviews.length > 0 && (
  <div className="average-rating">
    <h3>
      Average Rating:{" "}
      {(
        productReviews.reduce(
          (total, item) => total + Number(item.rating),
          0
        ) / productReviews.length
      ).toFixed(1)}{" "}
      ⭐
    </h3>

    <p>
      Based on {productReviews.length} Reviews
    </p>
  </div>
)}

      <h3>Customer Reviews</h3>

      {productReviews.length > 0 ? (
        productReviews.map((item) => (
          <div key={item.id}>
            <strong>{item.user_name}</strong>
            <p>{"⭐".repeat(item.rating)}</p>
            <p>{item.review}</p>
          </div>
        ))
      ) : (
        <p>No reviews yet. Be the first to review!</p>
      )}
    </div>
  </div>
)}

     {/* Rental Form */}
      {selectedProduct && (
        <section className="rental-form">
          <h2>Rent {selectedProduct.title}</h2>
          <p>Price: {selectedProduct.price}</p>
          <p>Security Deposit: ₹{selectedProduct.securityDeposit}</p>

          <p>Rental Duration: {tenure} Months </p>

          <p> 
            Total Rent: ₹
            {Number(selectedProduct.price.replace(/[^\d.]/g, "")) * tenure}
          </p>

        <h3>
          Total Amount: ₹
          {Number(selectedProduct.price.replace(/[^\d.]/g, "")) * tenure + selectedProduct.securityDeposit}
        </h3>
    

         <form
            onSubmit={async (e) => {
             e.preventDefault();

    const formData = new FormData(e.currentTarget);

   
const rentalData = {
  name: formData.get("name"),
  mobile: formData.get("mobile"),
  product_name: selectedProduct.title,
  monthly_price: Number(
    selectedProduct.price.replace(/[^\d.]/g, "")
  ),
  security_deposit: selectedProduct.securityDeposit,
  tenure: Number(formData.get("tenure")),
  total_amount:
    Number(selectedProduct.price.replace(/[^\d.]/g, "")) * tenure +
    selectedProduct.securityDeposit,
  payment_method: formData.get("payment_method"),
  delivery_date: formData.get("delivery_date"),
  delivery_address: formData.get("delivery_address"),
};

console.log("Rental data being sent:", rentalData);

try {
  const token = sessionStorage.getItem("customerToken");

  if (!token) {
    alert("Please login before submitting a rental request.");
    return;
  }

  const response = await fetch(
    "https://rentease-backend-ptha.onrender.com/rental-request",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(rentalData),
    }
  );

  const data = await response.json();
  alert(data.message);

  if (response.ok) {
    e.target.reset();
    setSelectedProduct(null);
  }
} catch (error) {
  alert("Backend se connection nahi ho paya.");
  console.error(error);
}
            }}
            >
            <input
              type="text"
              name="name"
              placeholder="Enter your full name"
              required
            />
            <label>Select Rental Duration:</label>

            <label>Select Payment Method:</label>

            <select name="payment_method" required defaultValue="">
            <option value="" disabled>Select Payment Method</option>
            <option value="COD">Cash on Delivery</option>
            <option value="UPI_DEMO">UPI (Demo Payment)</option>
            <option value="CARD_DEMO">Debit/Credit Card (Demo Payment)</option>
            </select>

            <select
               name="tenure"
               value={tenure}
               onChange={(e) =>
                setTenure(Number(e.target.value))}
               required>
              
              <option value="1">1 Month</option>
              <option value="3">3 Months</option>
              <option value="6">6 Months</option>
              <option value="12">12 Months</option>
            </select>
            <input
              type="tel"
              name="mobile"
              placeholder="Enter your mobile number"
              pattern="[0-9]{10}"
              title="Please enter a 10-digit mobile number"
              required
            />
            <label>Select Delivery Date:</label>
          <input
           type="date"
           name="delivery_date"
           min={new Date().toISOString().split("T")[0]}
           required
          />

          <label>Enter Delivery Address:</label>
       <textarea
        name="delivery_address"
         placeholder="Enter your complete delivery address"
          rows="3"
        required
        />

            <button type="submit">
              Submit Rental Request
            </button>

            <button
              type="button"
              onClick={() => setSelectedProduct(null)}
            >
              Cancel
            </button>
          </form>
        </section>
      )}
      {/* About Section */}
      <section className="about" id="about">
        <h2>Why Choose RentEase?</h2>
        <p>
          A simple way to discover rental homes, compare properties, and find
          your next home.
        </p>
      </section>

      {/* Footer / Contact */}
      <footer id="contact">
        <h2>RentEase</h2>
        <p>Making your home search easier.</p>
        <p>© 2026 RentEase. All rights reserved.</p>
      </footer>
    </div>
  );
}

export default App;