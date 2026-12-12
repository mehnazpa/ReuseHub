
import {
  BookOpen,
  Shirt,
  Armchair,
  Laptop,
  House,
  Shovel,
  ArrowUpRight
} from "lucide-react";

import "./Categories.css";

function Categories() {

  const categories = [
    {
      name: "Books",
      description: "Textbooks, novels and study materials",
      icon: <BookOpen size={22} />
    },
    {
      name: "Clothes",
      description: "Clothing and wearable accessories",
      icon: <Shirt size={22} />
    },
    {
      name: "Furniture",
      description: "Chairs, tables and home furniture",
      icon: <Armchair size={22} />
    },
    {
      name: "Electronics",
      description: "Laptops, gadgets and useful devices",
      icon: <Laptop size={22} />
    },
    {
      name: "Household Items",
      description: "Kitchen and everyday essentials",
      icon: <House size={22} />
    },
    {
      name: "Agricultural Tools",
      description: "Farming and gardening equipment",
      icon: <Shovel size={22} />
    }
  ];

  return (
    <section className="categories-section" id="categories">

      <div className="categories-container">

        <div className="categories-heading">

          <div>
            <span className="section-tag">Explore Resources</span>

            <h2>Donation Categories</h2>

            <p>
              Explore different types of resources available
              for sharing and donation.
            </p>
          </div>

          <span className="categories-count">
            6 Categories
          </span>

        </div>

        <div className="categories-grid">

          {categories.map((category, index) => (
            <div className="category-card" key={index}>

              <div className="category-icon">
                {category.icon}
              </div>

              <div className="category-info">
                <h3>{category.name}</h3>
                <p>{category.description}</p>
              </div>

              <ArrowUpRight
                size={17}
                className="category-arrow"
              />

            </div>
          ))}

        </div>

      </div>

    </section>
  );
}

export default Categories;
