using System.Security;
using InventoryPro.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;

namespace InventoryPro.Infrastructure.Data;

public static class DatabaseSeeder
{
    private record SeedProductSpec(
        string Category,
        string Brand,
        string Name,
        string Size,
        string Unit,
        decimal PurchasePrice,
        decimal MRP,
        decimal SellingPrice,
        int Stock,
        int MinStock,
        string Description);

    public static async Task SeedAsync(
        InventoryProDbContext context,
        IConfiguration configuration,
        Func<string, string> hashPassword,
        string? webRootPath = null)
    {
        var now = DateTime.UtcNow;

        // 1. Seed or explicitly reset single Admin account
var adminEmail = (configuration["AdminAccount:Email"] ?? "admin@inventorypro.com")
    .Trim().ToLowerInvariant();

var adminUser = await context.Users.FirstOrDefaultAsync(
    u => u.Email.ToLower() == adminEmail && !u.IsDeleted);

if (adminUser == null)
{
    adminUser = new User
    {
        UserId = Guid.NewGuid(),
        FullName = configuration["AdminAccount:FullName"] ?? "System Administrator",
        Email = adminEmail,
        Username = configuration["AdminAccount:Username"] ?? "admin",
        MobileNumber = "9876543210",
        PasswordHash = hashPassword(configuration["AdminAccount:Password"] ?? "Admin@123456"),
        Role = "Admin",
        AccountStatus = "Active",
        CreatedAt = now,
        UpdatedAt = now,
        IsDeleted = false
    };

    context.Users.Add(adminUser);
    await context.SaveChangesAsync();
}
else if (bool.TryParse(configuration["AdminAccount:ResetPassword"], out var resetPassword)
         && resetPassword)
{
    var newPassword = configuration["AdminAccount:Password"];

    if (string.IsNullOrWhiteSpace(newPassword))
        throw new InvalidOperationException("AdminAccount:Password is required for password reset.");

    adminUser.PasswordHash = hashPassword(newPassword);
    adminUser.UpdatedAt = now;

    await context.SaveChangesAsync();
}

        // Ensure default ShopSettings exist
        if (!await context.ShopSettings.AnyAsync())
        {
            context.ShopSettings.Add(new ShopSettings
            {
                ShopSettingsId = Guid.NewGuid(),
                ShopName = "InventoryPro Retail Mart",
                ShopAddress = "123 MG Road, Indiranagar, Bengaluru 560038",
                ContactNumber = "+91 9876543210",
                Email = "support@inventorypro.com",
                GSTIN = "29AABCU9603R1Z0",
                Currency = "INR",
                UPIMerchantId = "inventorypro@icici",
                DefaultGSTRate = 0,
                LowStockAlertThreshold = 10,
                PurchaseApprovalLimit = 50000,
                UpdatedAt = now,
                UpdatedBy = adminUser.UserId
            });
            await context.SaveChangesAsync();
        }

        // 2. Seed Demo Manager Account: Rahul Sharma (manager@inventorypro.com / Manager@123)
        var managerEmail = "manager@inventorypro.com";
        var managerUser = await context.Users
            .Include(u => u.ManagerDetails)
            .FirstOrDefaultAsync(u => u.Email.ToLower() == managerEmail && !u.IsDeleted);

        if (managerUser == null)
        {
            managerUser = new User
            {
                UserId = Guid.NewGuid(),
                FullName = "Rahul Sharma",
                Email = managerEmail,
                Username = "manager",
                MobileNumber = "9876543211",
                PasswordHash = hashPassword("Manager@123"),
                Role = "Manager",
                AccountStatus = "Active",
                CreatedAt = now,
                UpdatedAt = now,
                IsDeleted = false
            };
            context.Users.Add(managerUser);
            await context.SaveChangesAsync();
        }

        if (!await context.ManagerDetails.AnyAsync(m => m.UserId == managerUser.UserId))
        {
            var mgrId = "MGR-10001";
            if (await context.ManagerDetails.AnyAsync(m => m.ManagerId == mgrId))
                mgrId = $"MGR-{10001 + await context.ManagerDetails.CountAsync()}";

            context.ManagerDetails.Add(new ManagerDetail
            {
                ManagerDetailId = Guid.NewGuid(),
                UserId = managerUser.UserId,
                ManagerId = mgrId,
                Department = "Store Operations",
                Address = "Koramangala, Bengaluru",
                PermissionLevel = "FullProductManagement",
                RegistrationDate = now,
                ApprovalStatus = "Approved",
                ApprovedBy = adminUser.UserId,
                ApprovedAt = now,
                CreatedAt = now,
                IsActive = true
            });
            await context.SaveChangesAsync();
        }

        // 3. Seed Demo Billing Staff Account: Amit Verma (staff@inventorypro.com / Staff@123)
        var staffEmail = "staff@inventorypro.com";
        var staffUser = await context.Users
            .Include(u => u.StaffDetails)
            .FirstOrDefaultAsync(u => u.Email.ToLower() == staffEmail && !u.IsDeleted);

        if (staffUser == null)
        {
            staffUser = new User
            {
                UserId = Guid.NewGuid(),
                FullName = "Amit Verma",
                Email = staffEmail,
                Username = "staff",
                MobileNumber = "9876543212",
                PasswordHash = hashPassword("Staff@123"),
                Role = "Staff",
                AccountStatus = "Active",
                CreatedAt = now,
                UpdatedAt = now,
                IsDeleted = false
            };
            context.Users.Add(staffUser);
            await context.SaveChangesAsync();
        }

        if (!await context.StaffDetails.AnyAsync(s => s.UserId == staffUser.UserId))
        {
            var stId = "ST-01001";
            if (await context.StaffDetails.AnyAsync(s => s.StaffId == stId))
                stId = $"ST-{(1001 + await context.StaffDetails.CountAsync()).ToString().PadLeft(5, '0')}";

            context.StaffDetails.Add(new StaffDetail
            {
                StaffDetailId = Guid.NewGuid(),
                UserId = staffUser.UserId,
                StaffId = stId,
                Designation = "Billing Staff",
                Address = "HSR Layout, Bengaluru",
                RegistrationDate = now,
                ApprovalStatus = "Approved",
                ApprovedBy = adminUser.UserId,
                ApprovedAt = now,
                IsActive = true
            });
            await context.SaveChangesAsync();
        }

        // 4. Seed 10 Categories
        var categorySpecs = new (string Name, string Description)[]
        {
            ("Cooking Oil", "Edible refined, mustard, sunflower, groundnut, and blended cooking oils"),
            ("Personal Care", "Soaps, body washes, handwashes, and daily hygiene essentials"),
            ("Hair Care", "Shampoos, conditioners, hair oils, and scalp treatments"),
            ("Skin Care", "Moisturizers, face washes, creams, sunscreens, and lip care"),
            ("Grocery & Staples", "Atta, basmati rice, pulses, salt, sugar, and daily staples"),
            ("Dairy Products", "Milk, butter, paneer, cheese, ghee, curd, and dairy beverages"),
            ("Snacks & Biscuits", "Biscuits, cookies, chips, namkeen, and savoury snacks"),
            ("Beverages", "Soft drinks, fruit juices, energy drinks, tea, and coffee"),
            ("Household Cleaning", "Detergents, dishwash liquids, floor cleaners, and disinfectants"),
            ("Spices & Masala", "Whole spices, ground powders, and blended Indian masalas")
        };

        var existingCategories = await context.Categories.ToDictionaryAsync(c => c.CategoryName, c => c);
        foreach (var (name, desc) in categorySpecs)
        {
            if (!existingCategories.ContainsKey(name))
            {
                var cat = new Category
                {
                    CategoryId = Guid.NewGuid(),
                    CategoryName = name,
                    Description = desc,
                    IsActive = true,
                    CreatedAt = now,
                    UpdatedAt = now,
                    CreatedBy = managerUser.UserId
                };
                context.Categories.Add(cat);
                existingCategories[name] = cat;
            }
        }
        await context.SaveChangesAsync();

        // 5. Seed 200 Sample Products (20 per category) + Brands
        var specs = Get200ProductSpecs();
        var existingBrands = await context.Brands.ToDictionaryAsync(b => b.BrandName, b => b, StringComparer.OrdinalIgnoreCase);

        foreach (var brandName in specs.Select(s => s.Brand).Distinct(StringComparer.OrdinalIgnoreCase))
        {
            if (!existingBrands.ContainsKey(brandName))
            {
                var brand = new Brand
                {
                    BrandId = Guid.NewGuid(),
                    BrandName = brandName,
                    Description = $"{brandName} retail consumer goods",
                    IsActive = true,
                    CreatedAt = now,
                    UpdatedAt = now,
                    CreatedBy = managerUser.UserId
                };
                context.Brands.Add(brand);
                existingBrands[brandName] = brand;
            }
        }
        await context.SaveChangesAsync();

        var existingProductCodes = new HashSet<string>(
            await context.Products.Select(p => p.ProductCode).ToListAsync(),
            StringComparer.OrdinalIgnoreCase);

        var existingSkus = new HashSet<string>(
            await context.Products.Select(p => p.SKU).ToListAsync(),
            StringComparer.OrdinalIgnoreCase);

        string? imageDir = null;
        if (!string.IsNullOrWhiteSpace(webRootPath))
        {
            imageDir = Path.Combine(webRootPath, "images", "products");
            Directory.CreateDirectory(imageDir);
        }

        for (int i = 0; i < specs.Count; i++)
        {
            var spec = specs[i];
            var seq = i + 1;
            var productCode = $"PRD-{seq.ToString().PadLeft(4, '0')}";
            var catPrefix = new string(spec.Category.Where(char.IsLetterOrDigit).Take(3).ToArray()).ToUpperInvariant().PadRight(3, 'X');
            var brandPrefix = new string(spec.Brand.Where(char.IsLetterOrDigit).Take(3).ToArray()).ToUpperInvariant().PadRight(3, 'X');
            var sku = $"SKU-{catPrefix}-{brandPrefix}-{seq.ToString().PadLeft(4, '0')}";

            var imageUrl = $"/images/products/{productCode}.svg";
            if (imageDir != null)
            {
                var svgPath = Path.Combine(imageDir, $"{productCode}.svg");
                if (!File.Exists(svgPath))
                    await File.WriteAllTextAsync(svgPath, BuildProductSvg(productCode, spec));
            }

            if (existingProductCodes.Contains(productCode) || existingSkus.Contains(sku))
                continue;

            var category = existingCategories[spec.Category];
            var brand = existingBrands[spec.Brand];
            var productId = Guid.NewGuid();

            var product = new Product
            {
                ProductId = productId,
                ProductCode = productCode,
                ProductName = spec.Name,
                SKU = sku,
                CategoryId = category.CategoryId,
                BrandId = brand.BrandId,
                Brand = spec.Brand,
                SizeOrWeight = spec.Size,
                Description = spec.Description,
                PurchasePrice = spec.PurchasePrice,
                MRP = spec.MRP,
                SellingPrice = spec.SellingPrice,
                InitialStock = spec.Stock,
                CurrentStock = spec.Stock,
                MinimumStockLevel = spec.MinStock,
                Unit = spec.Unit,
                GstRate = 0,
                Barcode = $"890{seq.ToString().PadLeft(10, '0')}",
                IsActive = true,
                CreatedAt = now,
                UpdatedAt = now,
                CreatedBy = managerUser.UserId,
                IsDeleted = false
            };

            context.Products.Add(product);
            context.ProductImages.Add(new ProductImage
            {
                ProductImageId = Guid.NewGuid(),
                ProductId = productId,
                ImageUrl = imageUrl,
                IsPrimary = true,
                UploadedAt = now
            });

            if (spec.Stock > 0)
            {
                context.StockMovements.Add(new StockMovement
                {
                    StockMovementId = Guid.NewGuid(),
                    ProductId = productId,
                    PreviousQuantity = 0,
                    QuantityChanged = spec.Stock,
                    NewQuantity = spec.Stock,
                    TransactionType = "In",
                    Reason = "Initial Catalog Seed",
                    ReferenceNumber = productCode,
                    UpdatedBy = managerUser.UserId,
                    CreatedAt = now
                });
            }

            existingProductCodes.Add(productCode);
            existingSkus.Add(sku);
        }

        await context.SaveChangesAsync();

        // 6. Seed default active Discounts if none exist
        if (!await context.Discounts.AnyAsync())
        {
            var festivalId = Guid.NewGuid();
            context.Discounts.Add(new Discount
            {
                DiscountId = festivalId,
                OfferName = "Diwali Mega Sale",
                Description = "10% instant discount on total bill above ₹500",
                DiscountType = "Percentage",
                DiscountValue = 10,
                DiscountScope = "EntireBill",
                MinimumBillAmount = 500,
                MaximumDiscount = 300,
                StartDate = now.AddDays(-7),
                EndDate = now.AddDays(60),
                Status = "Active",
                IsActive = true,
                CreatedBy = adminUser.UserId,
                CreatedAt = now,
                UpdatedAt = now
            });

            var catDiscountId = Guid.NewGuid();
            var cookingOilCat = existingCategories["Cooking Oil"];
            context.Discounts.Add(new Discount
            {
                DiscountId = catDiscountId,
                OfferName = "Cooking Oil Savings",
                Description = "5% off on all Cooking Oil items",
                DiscountType = "Percentage",
                DiscountValue = 5,
                DiscountScope = "SelectedCategories",
                StartDate = now.AddDays(-5),
                EndDate = now.AddDays(45),
                Status = "Active",
                IsActive = true,
                CreatedBy = adminUser.UserId,
                CreatedAt = now,
                UpdatedAt = now
            });
            context.DiscountCategories.Add(new DiscountCategory
            {
                DiscountCategoryId = Guid.NewGuid(),
                DiscountId = catDiscountId,
                CategoryId = cookingOilCat.CategoryId
            });

            await context.SaveChangesAsync();
        }
    }

    private static string BuildProductSvg(string code, SeedProductSpec spec)
    {
        var palette = spec.Category switch
        {
            "Cooking Oil" => ("#FEF3C7", "#D97706", "OIL"),
            "Personal Care" => ("#FCE7F3", "#DB2777", "CARE"),
            "Hair Care" => ("#EDE9FE", "#7C3AED", "HAIR"),
            "Skin Care" => ("#FFE4E6", "#E11D48", "SKIN"),
            "Grocery & Staples" => ("#ECFDF5", "#059669", "GRC"),
            "Dairy Products" => ("#E0F2FE", "#0284C7", "DAIRY"),
            "Snacks & Biscuits" => ("#FFEDD5", "#EA580C", "SNK"),
            "Beverages" => ("#DBEAFE", "#2563EB", "BEV"),
            "Household Cleaning" => ("#CCFBF1", "#0D9488", "CLN"),
            _ => ("#FEF9C3", "#CA8A04", "SPC")
        };

        var safeBrand = SecurityElement.Escape(spec.Brand);
        var safeSize = SecurityElement.Escape(spec.Size);

        return $@"<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160' viewBox='0 0 160 160'>
  <rect width='160' height='160' rx='20' fill='{palette.Item1}'/>
  <rect x='12' y='12' width='136' height='136' rx='14' fill='#FFFFFF' stroke='{palette.Item2}' stroke-width='2.5'/>
  <rect x='26' y='24' width='108' height='28' rx='8' fill='{palette.Item2}'/>
  <text x='80' y='43' text-anchor='middle' font-family='Arial, sans-serif' font-size='12' font-weight='bold' fill='#FFFFFF'>{palette.Item3} • {code}</text>
  <text x='80' y='88' text-anchor='middle' font-family='Arial, sans-serif' font-size='14' font-weight='bold' fill='#082B63'>{safeBrand}</text>
  <text x='80' y='112' text-anchor='middle' font-family='Arial, sans-serif' font-size='13' font-weight='600' fill='#475569'>{safeSize}</text>
  <text x='80' y='134' text-anchor='middle' font-family='Arial, sans-serif' font-size='10' fill='#64748B'>InventoryPro</text>
</svg>";
    }

    private static List<SeedProductSpec> Get200ProductSpecs()
    {
        return new List<SeedProductSpec>
        {
            // 1. Cooking Oil (20)
            new("Cooking Oil", "Fortune", "Fortune Sunlite Refined Sunflower Oil", "1L", "Liter", 125, 160, 145, 55, 10, "Light & healthy refined sunflower cooking oil 1L pouch"),
            new("Cooking Oil", "Fortune", "Fortune Sunlite Refined Sunflower Oil", "5L", "Jar", 620, 775, 710, 28, 6, "Family pack refined sunflower oil 5L jar"),
            new("Cooking Oil", "Fortune", "Fortune Kachi Ghani Mustard Oil", "1L", "Bottle", 142, 185, 168, 48, 10, "Pure cold-pressed mustard oil 1L bottle"),
            new("Cooking Oil", "Fortune", "Fortune Soyabean Health Oil", "1L", "Liter", 118, 150, 138, 60, 12, "Refined soyabean oil rich in omega-3"),
            new("Cooking Oil", "Saffola", "Saffola Gold Blended Cooking Oil", "1L", "Liter", 135, 175, 155, 52, 10, "Heart-healthy dual-seed blended oil 1L"),
            new("Cooking Oil", "Saffola", "Saffola Active Pro Weight Watchers Oil", "1L", "Liter", 138, 180, 162, 42, 10, "Low-absorption rice bran & soyabean oil"),
            new("Cooking Oil", "Saffola", "Saffola Total Heart Healthy Oil", "2L", "Jar", 295, 380, 345, 30, 8, "Antioxidant-rich blended cooking oil 2L"),
            new("Cooking Oil", "Dhara", "Dhara Kachi Ghani Mustard Oil", "1L", "Liter", 140, 180, 165, 45, 10, "Traditional pungent mustard oil 1L"),
            new("Cooking Oil", "Dhara", "Dhara Refined Vegetable Oil", "1L", "Liter", 122, 155, 142, 50, 10, "Low-absorb refined vegetable cooking oil"),
            new("Cooking Oil", "Dhara", "Dhara Groundnut Filtered Oil", "1L", "Bottle", 168, 215, 195, 36, 8, "Aromatic filtered groundnut oil 1L"),
            new("Cooking Oil", "Gemini", "Gemini Refined Sunflower Oil", "1L", "Liter", 124, 158, 144, 58, 10, "Nutri-fresh refined sunflower oil 1L"),
            new("Cooking Oil", "Gemini", "Gemini Pure Groundnut Oil", "1L", "Bottle", 172, 220, 198, 32, 8, "100% pure groundnut cooking oil"),
            new("Cooking Oil", "Emami Healthy & Tasty", "Emami Healthy & Tasty Sunflower Oil", "1L", "Liter", 120, 155, 140, 44, 10, "Vitamin A & D fortified sunflower oil"),
            new("Cooking Oil", "Emami Healthy & Tasty", "Emami Smart Balance Rice Bran Oil", "1L", "Liter", 130, 168, 152, 38, 8, "Oryzanol-rich refined rice bran oil"),
            new("Cooking Oil", "Emami Healthy & Tasty", "Emami Kachchi Ghani Mustard Oil", "500ml", "Bottle", 74, 98, 88, 62, 12, "Pure mustard oil 500ml bottle"),
            new("Cooking Oil", "Sundrop", "Sundrop Heart Blended Oil", "1L", "Liter", 145, 190, 172, 40, 10, "Refined corn and sunflower blend 1L"),
            new("Cooking Oil", "Sundrop", "Sundrop Superlite Advanced Oil", "1L", "Liter", 148, 195, 175, 34, 8, "Extra-light cooking oil 1L"),
            new("Cooking Oil", "Patanjali", "Patanjali Kachi Ghani Mustard Oil", "1L", "Bottle", 136, 175, 158, 46, 10, "Cold pressed natural mustard oil"),
            new("Cooking Oil", "Patanjali", "Patanjali Groundnut Oil", "1L", "Bottle", 175, 225, 205, 25, 8, "Natural filtered groundnut oil 1L"),
            new("Cooking Oil", "Patanjali", "Patanjali Rice Bran Oil", "1L", "Liter", 126, 165, 148, 8, 10, "Physically refined rice bran oil 1L"),

            // 2. Personal Care (20)
            new("Personal Care", "Dove", "Dove Cream Beauty Bathing Bar", "100g", "Pack", 48, 65, 58, 85, 15, "Moisturizing cream beauty soap bar 100g"),
            new("Personal Care", "Dove", "Dove Cream Beauty Bathing Bar (Pack of 3)", "3x100g", "Multipack", 138, 185, 168, 45, 10, "Value pack of 3 Dove moisturizing bars"),
            new("Personal Care", "Dove", "Dove Deeply Nourishing Body Wash", "250ml", "Bottle", 165, 220, 198, 36, 8, "Gentle moisturizing shower gel 250ml"),
            new("Personal Care", "Lux", "Lux Velvet Touch Soap Bar", "100g", "Pack", 28, 35, 32, 110, 20, "Jasmine & almond oil fragrant bathing soap"),
            new("Personal Care", "Lux", "Lux Soft Touch Rose & Vitamin E Soap", "150g", "Pack", 42, 55, 49, 75, 15, "French rose & almond oil soap 150g"),
            new("Personal Care", "Lux", "Lux Botanicals Body Wash", "245ml", "Bottle", 140, 190, 169, 34, 8, "Floral botanicals refreshing body wash"),
            new("Personal Care", "Lifebuoy", "Lifebuoy Total 10 Germ Protection Soap", "125g", "Pack", 29, 38, 34, 120, 20, "Active silver formula germ protection soap"),
            new("Personal Care", "Lifebuoy", "Lifebuoy Total 10 Handwash Refill", "750ml", "Pouch", 88, 119, 105, 52, 10, "Antibacterial liquid handwash refill pouch"),
            new("Personal Care", "Lifebuoy", "Lifebuoy Lemon Fresh Soap (Pack of 4)", "4x125g", "Multipack", 112, 148, 132, 48, 10, "Refreshing lemon germ protection soap pack"),
            new("Personal Care", "Pears", "Pears Pure & Gentle Glycerine Soap", "125g", "Pack", 52, 70, 62, 70, 15, "Classic translucent glycerine soap bar"),
            new("Personal Care", "Pears", "Pears Oil Clear & Glow Soap", "125g", "Pack", 55, 74, 65, 64, 12, "Lemon flower extract gentle soap"),
            new("Personal Care", "Pears", "Pears Pure & Gentle Body Wash", "250ml", "Bottle", 155, 210, 185, 30, 8, "Mild soap-free glycerine shower gel"),
            new("Personal Care", "Santoor", "Santoor Sandal & Turmeric Soap", "100g", "Pack", 27, 36, 33, 95, 20, "Sandalwood and turmeric glowing skin soap"),
            new("Personal Care", "Santoor", "Santoor Sandal & Turmeric (Pack of 4)", "4x150g", "Multipack", 136, 178, 160, 50, 10, "Family pack Santoor bathing bars"),
            new("Personal Care", "Santoor", "Santoor Fresh Handwash", "750ml", "Pouch", 85, 115, 99, 44, 10, "Sandal & tulsi gentle handwash refill"),
            new("Personal Care", "Dettol", "Dettol Original Germ Protection Soap", "125g", "Pack", 36, 48, 43, 92, 15, "Trusted pine fragrance antibacterial soap"),
            new("Personal Care", "Dettol", "Dettol Skincare Liquid Handwash Pump", "200ml", "Bottle", 78, 105, 94, 58, 12, "Moisturizing antibacterial handwash pump"),
            new("Personal Care", "Dettol", "Dettol Antiseptic Liquid", "550ml", "Bottle", 168, 220, 198, 42, 10, "First-aid antiseptic disinfectant liquid"),
            new("Personal Care", "Cinthol", "Cinthol Original Deodorant Soap", "100g", "Pack", 32, 42, 38, 68, 15, "Classic cooling deodorant bath soap"),
            new("Personal Care", "Fiama", "Fiama Gel Bar Celebration Pack", "3x125g", "Multipack", 175, 240, 212, 7, 10, "Skin-conditioning gel bathing bar trio"),

            // 3. Hair Care (20)
            new("Hair Care", "Clinic Plus", "Clinic Plus Strong & Long Health Shampoo", "340ml", "Bottle", 165, 225, 199, 54, 10, "Milk protein shampoo for strong hair"),
            new("Hair Care", "Clinic Plus", "Clinic Plus Strong & Long Shampoo", "650ml", "Bottle", 295, 399, 355, 32, 8, "Value pack milk protein family shampoo"),
            new("Hair Care", "Clinic Plus", "Clinic Plus Egg Protein Shampoo", "340ml", "Bottle", 170, 230, 205, 38, 10, "Nourishing egg protein strength shampoo"),
            new("Hair Care", "Sunsilk", "Sunsilk Stunning Black Shine Shampoo", "340ml", "Bottle", 185, 250, 222, 48, 10, "Amla pearl complex shiny black hair shampoo"),
            new("Hair Care", "Sunsilk", "Sunsilk Lusciously Thick & Long Shampoo", "340ml", "Bottle", 185, 250, 222, 42, 10, "Keratin yoghurt formula thick hair shampoo"),
            new("Hair Care", "Sunsilk", "Sunsilk Coconut Water & Aloe Conditioner", "180ml", "Bottle", 132, 175, 158, 35, 8, "Lightweight hydration conditioner 180ml"),
            new("Hair Care", "Dove", "Dove Hair Fall Rescue Shampoo", "180ml", "Bottle", 115, 160, 145, 60, 12, "Nutrilock actives anti-hairfall shampoo 180ml"),
            new("Hair Care", "Dove", "Dove Intense Repair Shampoo", "340ml", "Bottle", 245, 330, 292, 40, 10, "Keratin repair actives damaged hair shampoo"),
            new("Hair Care", "Dove", "Dove Intense Repair Conditioner", "175ml", "Bottle", 155, 210, 188, 36, 8, "Deep nourishing repair hair conditioner"),
            new("Hair Care", "Head & Shoulders", "Head & Shoulders Cool Menthol Shampoo", "340ml", "Bottle", 255, 345, 305, 45, 10, "Cooling anti-dandruff scalp shampoo"),
            new("Hair Care", "Head & Shoulders", "Head & Shoulders Smooth & Silky Shampoo", "340ml", "Bottle", 255, 345, 305, 40, 10, "Anti-dandruff moisturizing hair shampoo"),
            new("Hair Care", "Head & Shoulders", "Head & Shoulders Anti-Hairfall Shampoo", "180ml", "Bottle", 148, 199, 178, 50, 10, "Dandruff protection & hair strength shampoo"),
            new("Hair Care", "Pantene", "Pantene Hair Fall Control Shampoo", "340ml", "Bottle", 230, 315, 278, 38, 10, "Pro-V nutrient blend hair fall shampoo"),
            new("Hair Care", "Pantene", "Pantene Silky Smooth Care Shampoo", "340ml", "Bottle", 230, 315, 278, 34, 8, "Frizz-control silky smooth shampoo"),
            new("Hair Care", "Pantene", "Pantene Open Hair Miracle Serum", "180ml", "Bottle", 195, 265, 235, 28, 6, "Leave-in Pro-V hair nourishment cream"),
            new("Hair Care", "Parachute", "Parachute 100% Pure Coconut Oil", "300ml", "Bottle", 102, 135, 122, 72, 15, "Unrefined natural pure coconut hair oil"),
            new("Hair Care", "Parachute", "Parachute 100% Pure Coconut Oil", "600ml", "Bottle", 192, 255, 228, 48, 10, "Value pack 600ml pure coconut oil"),
            new("Hair Care", "Parachute", "Parachute Advansed Jasmine Hair Oil", "300ml", "Bottle", 108, 145, 130, 56, 12, "Non-sticky jasmine & vitamin E hair oil"),
            new("Hair Care", "Tresemme", "Tresemme Keratin Smooth Shampoo", "340ml", "Bottle", 295, 399, 349, 28, 6, "Argan oil keratin salon-smooth shampoo"),
            new("Hair Care", "Indulekha", "Indulekha Bringha Hair Oil", "100ml", "Bottle", 345, 450, 399, 0, 5, "Ayurvedic bhringraj hair fall control oil"),

            // 4. Skin Care (20)
            new("Skin Care", "Nivea", "Nivea Soft Light Moisturizing Cream", "100ml", "Jar", 145, 199, 175, 58, 10, "Jojoba oil & vitamin E non-greasy cream"),
            new("Skin Care", "Nivea", "Nivea Soft Light Moisturizing Cream", "200ml", "Jar", 248, 335, 295, 38, 8, "Family jar light moisturizing skin cream"),
            new("Skin Care", "Nivea", "Nivea Nourishing Body Milk Lotion", "400ml", "Bottle", 315, 425, 375, 34, 8, "48h deep moisture almond oil body lotion"),
            new("Skin Care", "Ponds", "Ponds Super Light Gel Moisturizer", "100g", "Jar", 185, 249, 219, 44, 10, "Hyaluronic acid & vitamin E oil-free gel"),
            new("Skin Care", "Ponds", "Ponds Bright Beauty Spot-less Glow Face Wash", "100g", "Tube", 125, 169, 149, 52, 10, "Pro-vitamin B3 brightening daily face wash"),
            new("Skin Care", "Ponds", "Ponds Dreamflower Fragrant Talc", "200g", "Bottle", 118, 155, 139, 46, 10, "Soft pink lily fragrant talcum powder"),
            new("Skin Care", "Lakme", "Lakme Peach Milk Soft Creme", "100g", "Jar", 172, 230, 205, 40, 10, "24-hour moisture peach milk face moisturizer"),
            new("Skin Care", "Lakme", "Lakme Sun Expert SPF 50 Sunscreen", "50ml", "Tube", 225, 299, 265, 36, 8, "Ultra matte UVA/UVB broad spectrum SPF 50"),
            new("Skin Care", "Lakme", "Lakme Blush & Glow Strawberry Face Wash", "100g", "Tube", 162, 215, 189, 42, 10, "Antioxidant fruit extract gel face wash"),
            new("Skin Care", "Himalaya", "Himalaya Purifying Neem Face Wash", "150ml", "Tube", 155, 210, 185, 65, 12, "Neem & turmeric pimple-clearing face wash"),
            new("Skin Care", "Himalaya", "Himalaya Rich Cocoa Butter Body Cream", "200ml", "Jar", 175, 235, 208, 38, 8, "Intensive moisturizing cocoa butter body cream"),
            new("Skin Care", "Himalaya", "Himalaya Lip Balm", "10g", "Tube", 32, 45, 40, 90, 15, "Carrot seed & wheatgerm nourishing lip balm"),
            new("Skin Care", "Garnier", "Garnier Bright Complete Vitamin C Face Wash", "100g", "Tube", 142, 189, 168, 48, 10, "Yuzu lemon & vitamin C brightening cleanser"),
            new("Skin Care", "Garnier", "Garnier Bright Complete Vitamin C Serum", "30ml", "Bottle", 410, 549, 485, 24, 6, "30x Vitamin C anti-dark spot face serum"),
            new("Skin Care", "Garnier", "Garnier Micellar Cleansing Water", "125ml", "Bottle", 165, 225, 199, 32, 8, "Gentle all-in-1 makeup & dirt cleanser"),
            new("Skin Care", "Vaseline", "Vaseline Intensive Care Deep Moisture Lotion", "400ml", "Bottle", 285, 385, 339, 40, 10, "Pure oat extract dry skin body lotion"),
            new("Skin Care", "Vaseline", "Vaseline Original Pure Skin Jelly", "100g", "Jar", 82, 110, 98, 66, 12, "Triple-purified healing petroleum jelly"),
            new("Skin Care", "Vaseline", "Vaseline Lip Therapy Rosy Lips", "17g", "Tin", 118, 160, 142, 42, 10, "Soft pink tinted moisturizing lip tin"),
            new("Skin Care", "Cetaphil", "Cetaphil Gentle Skin Cleanser", "125ml", "Bottle", 295, 399, 355, 26, 6, "Dermatologist recommended sensitive skin cleanser"),
            new("Skin Care", "Plum", "Plum Green Tea Pore Cleansing Face Wash", "100ml", "Tube", 245, 345, 299, 6, 8, "Acne-control green tea glycolic face wash"),

            // 5. Grocery & Staples (20)
            new("Grocery & Staples", "Aashirvaad", "Aashirvaad Shudh Chakki Atta", "5kg", "Bag", 215, 275, 252, 60, 12, "100% MP whole wheat chakki fresh atta 5kg"),
            new("Grocery & Staples", "Aashirvaad", "Aashirvaad Shudh Chakki Atta", "10kg", "Bag", 415, 520, 478, 35, 8, "Family pack whole wheat atta 10kg"),
            new("Grocery & Staples", "Aashirvaad", "Aashirvaad Multigrain Atta", "5kg", "Bag", 275, 345, 318, 32, 8, "Six-grain nutritious atta blend 5kg"),
            new("Grocery & Staples", "Fortune", "Fortune Chakki Fresh Atta", "5kg", "Bag", 205, 265, 240, 44, 10, "Stone-ground whole wheat flour 5kg"),
            new("Grocery & Staples", "Fortune", "Fortune Everyday Basmati Rice", "5kg", "Bag", 445, 575, 520, 30, 8, "Aged slender daily basmati rice 5kg"),
            new("Grocery & Staples", "Fortune", "Fortune Soya Chunks", "200g", "Pack", 36, 48, 42, 75, 15, "High-protein soft soya chunks 200g"),
            new("Grocery & Staples", "Tata Salt", "Tata Salt Iodized Vacuum Evaporated", "1kg", "Pack", 22, 28, 26, 150, 25, "India's trusted iodized table salt 1kg"),
            new("Grocery & Staples", "Tata Salt", "Tata Salt Lite Low Sodium", "1kg", "Pack", 36, 46, 42, 65, 15, "15% lower sodium iodized salt 1kg"),
            new("Grocery & Staples", "Tata Salt", "Tata Rock Salt (Sendha Namak)", "1kg", "Pack", 88, 115, 102, 48, 10, "Natural pink rock salt for fasting & cooking"),
            new("Grocery & Staples", "India Gate", "India Gate Classic Basmati Rice", "5kg", "Bag", 785, 995, 895, 28, 6, "2-year aged extra-long grain basmati rice"),
            new("Grocery & Staples", "India Gate", "India Gate Dubar Basmati Rice", "5kg", "Bag", 520, 660, 595, 32, 8, "Aromatic medium-long grain basmati rice"),
            new("Grocery & Staples", "India Gate", "India Gate Feast Rozzana Rice", "1kg", "Pack", 102, 130, 118, 54, 12, "Daily cooking fragrant basmati rice 1kg"),
            new("Grocery & Staples", "Daawat", "Daawat Super Basmati Rice", "5kg", "Bag", 695, 890, 795, 26, 6, "Fluffy pearly white aged basmati rice 5kg"),
            new("Grocery & Staples", "Daawat", "Daawat Devaaya Basmati Rice", "5kg", "Bag", 495, 630, 565, 34, 8, "Everyday aromatic biryani & pulao rice"),
            new("Grocery & Staples", "Daawat", "Daawat Brown Basmati Rice", "1kg", "Pack", 132, 170, 152, 30, 8, "Whole-grain fiber-rich brown basmati rice"),
            new("Grocery & Staples", "Tata Sampann", "Tata Sampann Unpolished Toor Dal", "1kg", "Pack", 158, 198, 179, 55, 12, "Protein-rich unpolished arhar/toor dal 1kg"),
            new("Grocery & Staples", "Tata Sampann", "Tata Sampann Unpolished Moong Dal", "1kg", "Pack", 142, 180, 164, 52, 10, "Natural unpolished yellow moong dal 1kg"),
            new("Grocery & Staples", "Tata Sampann", "Tata Sampann Unpolished Chana Dal", "1kg", "Pack", 98, 125, 114, 60, 12, "Rich farm-sourced chana dal 1kg"),
            new("Grocery & Staples", "Tata Sampann", "Tata Sampann Thick Poha", "500g", "Pack", 38, 50, 45, 70, 15, "Fluffy flattened rice poha 500g"),
            new("Grocery & Staples", "Rajdhani", "Rajdhani Besan (Chickpea Flour)", "1kg", "Pack", 92, 120, 108, 48, 10, "Fine-ground pure chana dal besan 1kg"),

            // 6. Dairy Products (20)
            new("Dairy Products", "Amul", "Amul Taaza Toned Milk", "1L", "Carton", 64, 74, 72, 65, 15, "UHT treated fresh toned milk tetra pack"),
            new("Dairy Products", "Amul", "Amul Gold Full Cream Milk", "1L", "Carton", 72, 82, 80, 58, 15, "Rich creamy UHT full cream milk 1L"),
            new("Dairy Products", "Amul", "Amul Pasteurised Butter", "100g", "Pack", 51, 58, 56, 85, 20, "Utterly butterly delicious salted butter 100g"),
            new("Dairy Products", "Amul", "Amul Pasteurised Butter", "500g", "Pack", 248, 285, 275, 42, 10, "Family pack salted table butter 500g"),
            new("Dairy Products", "Amul", "Amul Fresh Malai Paneer", "200g", "Pack", 82, 95, 92, 48, 12, "Soft creamy fresh malai paneer block"),
            new("Dairy Products", "Amul", "Amul Processed Cheese Cubes", "200g", "Pack", 118, 138, 132, 44, 10, "8 individually wrapped processed cheese cubes"),
            new("Dairy Products", "Amul", "Amul Cheese Slices", "200g", "Pack", 128, 150, 142, 40, 10, "10 creamy sandwich cheese slices"),
            new("Dairy Products", "Amul", "Amul Pure Cow Ghee", "1L", "Tin", 565, 650, 625, 30, 8, "Granular aromatic pure cow ghee 1L"),
            new("Dairy Products", "Amul", "Amul Fresh Cream", "250ml", "Carton", 60, 70, 68, 50, 10, "Low-fat sterilized cooking & dessert cream"),
            new("Dairy Products", "Amul", "Amul Kool Elaichi Flavoured Milk", "180ml", "Bottle", 21, 25, 24, 95, 20, "Cardamom flavoured chilled milk drink"),
            new("Dairy Products", "Amul", "Amul Masti Spiced Buttermilk", "200ml", "Carton", 13, 16, 15, 100, 20, "Refreshing jeera spiced chaas tetra pack"),
            new("Dairy Products", "Mother Dairy", "Mother Dairy Classic Dahi", "400g", "Cup", 44, 52, 50, 52, 12, "Thick creamy probiotic cup curd 400g"),
            new("Dairy Products", "Mother Dairy", "Mother Dairy Ultimate Paneer", "200g", "Pack", 80, 95, 90, 40, 10, "Soft rich dairy paneer 200g"),
            new("Dairy Products", "Mother Dairy", "Mother Dairy Pure Cow Ghee", "1L", "Carton", 575, 660, 635, 24, 6, "Rich traditional cow ghee 1L"),
            new("Dairy Products", "Mother Dairy", "Mother Dairy Mishti Doi", "400g", "Cup", 65, 78, 74, 34, 8, "Bengali style caramelized sweet curd"),
            new("Dairy Products", "Mother Dairy", "Mother Dairy Toned Milk UHT", "1L", "Carton", 63, 73, 70, 56, 12, "Long-life toned milk 1L tetra pack"),
            new("Dairy Products", "Britannia", "Britannia Cheese Block", "200g", "Pack", 112, 135, 126, 38, 10, "Cow milk rich cheddar cheese block"),
            new("Dairy Products", "Britannia", "Britannia Winkin Cow Thick Shake Chocolate", "180ml", "Bottle", 28, 35, 33, 70, 15, "Belgian chocolate thick milkshake 180ml"),
            new("Dairy Products", "Gowardhan", "Gowardhan Pure Cow Ghee", "1L", "Jar", 595, 690, 655, 22, 6, "100% pure cow milk danedar ghee 1L"),
            new("Dairy Products", "Nestle", "Nestle a+ Slim Skimmed Milk", "1L", "Carton", 78, 92, 88, 0, 8, "Low-fat 99.8% fat-free UHT milk"),

            // 7. Snacks & Biscuits (20)
            new("Snacks & Biscuits", "Parle-G", "Parle-G Original Gluco Biscuits", "800g", "Pack", 72, 90, 85, 95, 20, "Classic glucose biscuits value family pack"),
            new("Snacks & Biscuits", "Parle-G", "Parle-G Gold Milk Glucose Biscuits", "100g", "Pack", 12, 15, 14, 140, 25, "Rich milk glucose tea-time biscuits"),
            new("Snacks & Biscuits", "Good Day", "Britannia Good Day Cashew Cookies", "200g", "Pack", 34, 45, 42, 85, 15, "Rich butter cookies loaded with cashews"),
            new("Snacks & Biscuits", "Good Day", "Britannia Good Day Butter Cookies", "250g", "Pack", 40, 50, 48, 78, 15, "Classic melt-in-mouth butter cookies"),
            new("Snacks & Biscuits", "Good Day", "Britannia Good Day Pista Almond Cookies", "200g", "Pack", 36, 45, 43, 68, 15, "Pistachio & almond crunchy cookies"),
            new("Snacks & Biscuits", "Oreo", "Cadbury Oreo Original Vanilla Creme", "120g", "Pack", 26, 35, 32, 90, 20, "Chocolate sandwich cookies with vanilla creme"),
            new("Snacks & Biscuits", "Oreo", "Cadbury Oreo Chocolate Creme Family Pack", "288g", "Pack", 68, 90, 82, 52, 10, "Family pack chocolate creme Oreo cookies"),
            new("Snacks & Biscuits", "Hide & Seek", "Parle Hide & Seek Chocolate Chip Cookies", "120g", "Pack", 25, 35, 32, 80, 15, "Moulded chocolate chip cookies 120g"),
            new("Snacks & Biscuits", "Hide & Seek", "Parle Hide & Seek Black Bourbon", "100g", "Pack", 24, 32, 30, 64, 12, "Dark choco-chip choco creme biscuits"),
            new("Snacks & Biscuits", "Lay's", "Lay's India's Magic Masala Chips", "50g", "Pack", 16, 20, 20, 130, 25, "Spicy Indian masala crispy potato chips"),
            new("Snacks & Biscuits", "Lay's", "Lay's Classic Salted Potato Chips", "90g", "Pack", 38, 50, 46, 72, 15, "Lightly salted golden potato chips 90g"),
            new("Snacks & Biscuits", "Lay's", "Lay's American Style Cream & Onion", "90g", "Pack", 38, 50, 46, 68, 15, "Creamy herb & onion flavoured potato chips"),
            new("Snacks & Biscuits", "Bingo", "Bingo Mad Angles Achaari Masti", "72g", "Pack", 16, 20, 20, 115, 20, "Tangy pickle flavoured triangular corn chips"),
            new("Snacks & Biscuits", "Bingo", "Bingo Tedhe Medhe Masala Tadka", "75g", "Pack", 16, 20, 20, 110, 20, "Crunchy masala spiced corn sticks"),
            new("Snacks & Biscuits", "Bingo", "Bingo Original Style Chilli Sprinkled", "90g", "Pack", 38, 50, 45, 58, 12, "Flat cut salted & chilli sprinkled chips"),
            new("Snacks & Biscuits", "Haldiram's", "Haldiram's Aloo Bhujia", "400g", "Pack", 82, 105, 96, 62, 12, "Crispy spiced potato & moth bean namkeen"),
            new("Snacks & Biscuits", "Haldiram's", "Haldiram's Khatta Meetha Mixture", "400g", "Pack", 78, 99, 92, 54, 10, "Sweet & tangy traditional Indian mixture"),
            new("Snacks & Biscuits", "Haldiram's", "Haldiram's Moong Dal Namkeen", "200g", "Pack", 44, 55, 52, 74, 15, "Salted crispy fried split yellow moong dal"),
            new("Snacks & Biscuits", "Kurkure", "Kurkure Masala Munch", "75g", "Pack", 16, 20, 20, 125, 25, "Crunchy cornmeal masala snacks"),
            new("Snacks & Biscuits", "Kurkure", "Kurkure Green Chutney Rajasthani Style", "75g", "Pack", 16, 20, 20, 9, 12, "Tangy mint & coriander chutney puffs"),

            // 8. Beverages (20)
            new("Beverages", "Coca-Cola", "Coca-Cola Original Taste", "750ml", "Bottle", 32, 40, 38, 95, 20, "Refreshing classic carbonated cola 750ml"),
            new("Beverages", "Coca-Cola", "Coca-Cola Party Pack", "2.25L", "Bottle", 78, 99, 94, 48, 10, "Large 2.25L party bottle Coca-Cola"),
            new("Beverages", "Coca-Cola", "Coca-Cola Zero Sugar Can", "300ml", "Can", 30, 40, 38, 60, 12, "Zero sugar refreshing cola can 300ml"),
            new("Beverages", "Pepsi", "Pepsi Cola Soft Drink", "750ml", "Bottle", 32, 40, 38, 88, 20, "Chilled fizzy Pepsi bottle 750ml"),
            new("Beverages", "Pepsi", "Pepsi Black Zero Sugar Can", "250ml", "Can", 28, 35, 34, 56, 12, "Bold zero-calorie cola can 250ml"),
            new("Beverages", "Sprite", "Sprite Lemon-Lime Refreshing Drink", "750ml", "Bottle", 32, 40, 38, 92, 20, "Crisp lemon-lime sparkling drink 750ml"),
            new("Beverages", "Sprite", "Sprite Family Pack", "2.25L", "Bottle", 78, 99, 94, 44, 10, "2.25L lemon-lime carbonated beverage"),
            new("Beverages", "Frooti", "Frooti Mango Drink Tetra Pack", "1L", "Carton", 52, 65, 62, 64, 12, "Juicy Alphonso mango drink 1L pack"),
            new("Beverages", "Frooti", "Frooti Mango Drink", "600ml", "Bottle", 32, 40, 38, 76, 15, "Fresh mango pulp beverage 600ml PET"),
            new("Beverages", "Real Juice", "Real Fruit Power Mixed Fruit Juice", "1L", "Carton", 92, 125, 112, 54, 10, "Blend of 9 fruits vitamin-rich juice 1L"),
            new("Beverages", "Real Juice", "Real Fruit Power Mango Juice", "1L", "Carton", 92, 125, 112, 48, 10, "Rich Indian mango fruit beverage 1L"),
            new("Beverages", "Real Juice", "Real Fruit Power Pomegranate Juice", "1L", "Carton", 104, 140, 125, 42, 10, "Antioxidant-rich pomegranate juice 1L"),
            new("Beverages", "Tropicana", "Tropicana 100% Orange Juice", "1L", "Carton", 108, 145, 130, 38, 8, "No added sugar 100% pure orange juice"),
            new("Beverages", "Tropicana", "Tropicana 100% Apple Juice", "1L", "Carton", 108, 145, 130, 36, 8, "Pure pressed apple juice 1L tetra pack"),
            new("Beverages", "Tropicana", "Tropicana Guava Delight", "1L", "Carton", 92, 125, 112, 44, 10, "Pink guava refreshing fruit drink"),
            new("Beverages", "Maaza", "Maaza Mango Drink", "1.2L", "Bottle", 58, 75, 70, 58, 12, "Thick pulpy mango beverage 1.2L"),
            new("Beverages", "Red Bull", "Red Bull Energy Drink", "250ml", "Can", 96, 125, 118, 45, 10, "Vitalizes body and mind energy drink can"),
            new("Beverages", "Nescafe", "Nescafe Classic Instant Coffee Jar", "90g", "Jar", 275, 345, 320, 34, 8, "100% pure Robusta instant coffee 90g"),
            new("Beverages", "Nescafe", "Nescafe Chilled Latte Can", "180ml", "Can", 36, 45, 42, 52, 12, "Ready-to-drink creamy cold coffee"),
            new("Beverages", "Tata Tea", "Tata Tea Gold Leaf", "500g", "Pack", 228, 285, 265, 46, 10, "Assam CTC with 15% long tea leaves"),

            // 9. Household Cleaning (20)
            new("Household Cleaning", "Surf Excel", "Surf Excel Easy Wash Detergent Powder", "1kg", "Pack", 112, 142, 130, 68, 12, "Tough stain removal detergent powder 1kg"),
            new("Household Cleaning", "Surf Excel", "Surf Excel Matic Top Load Liquid", "2L", "Bottle", 345, 445, 399, 36, 8, "Front-rate machine wash liquid detergent"),
            new("Household Cleaning", "Surf Excel", "Surf Excel Matic Front Load Powder", "2kg", "Box", 425, 535, 485, 30, 8, "Low-foam front load washing machine powder"),
            new("Household Cleaning", "Tide", "Tide Plus Extra Power Jasmine & Rose", "1kg", "Pack", 104, 135, 122, 62, 12, "Bright white clothes fragrant detergent 1kg"),
            new("Household Cleaning", "Tide", "Tide Plus Double Power Detergent", "4kg", "Bag", 395, 510, 460, 28, 6, "Value 4kg family laundry detergent bag"),
            new("Household Cleaning", "Tide", "Tide Matic Liquid Detergent", "1L", "Bottle", 185, 240, 215, 34, 8, "Fast-dissolving washing machine liquid"),
            new("Household Cleaning", "Ariel", "Ariel Complete Detergent Powder", "1kg", "Pack", 128, 165, 148, 52, 10, "One-wash tough stain removal powder"),
            new("Household Cleaning", "Ariel", "Ariel Matic Front Load Liquid", "2L", "Bottle", 385, 495, 445, 28, 6, "Deep fiber clean liquid detergent 2L"),
            new("Household Cleaning", "Ariel", "Ariel Matic Top Load Powder", "2kg", "Box", 435, 550, 495, 26, 6, "Top load machine stain remover powder"),
            new("Household Cleaning", "Vim", "Vim Dishwash Gel Lemon", "750ml", "Bottle", 132, 175, 155, 65, 12, "Concentrated lemon grease-cutter dish gel"),
            new("Household Cleaning", "Vim", "Vim Dishwash Gel Refill Pouch", "1.8L", "Pouch", 265, 345, 305, 38, 8, "Jumbo refill pouch lemon dishwash gel"),
            new("Household Cleaning", "Vim", "Vim Dishwash Bar (Pack of 3)", "3x200g", "Multipack", 48, 63, 57, 84, 15, "Anti-soggy long-lasting dishwash bars"),
            new("Household Cleaning", "Harpic", "Harpic Power Plus Toilet Cleaner", "1L", "Bottle", 162, 210, 188, 58, 12, "10x better stain & germ removal toilet cleaner"),
            new("Household Cleaning", "Harpic", "Harpic Bathroom Cleaner Floral", "1L", "Bottle", 172, 225, 198, 42, 10, "Descaling tile & sink disinfectant cleaner"),
            new("Household Cleaning", "Lizol", "Lizol Disinfectant Surface Cleaner Citrus", "2L", "Bottle", 315, 415, 369, 44, 10, "Kills 99.9% germs citrus floor cleaner"),
            new("Household Cleaning", "Lizol", "Lizol Floral Disinfectant Floor Cleaner", "1L", "Bottle", 168, 220, 195, 56, 12, "Pine-free fresh floral surface disinfectant"),
            new("Household Cleaning", "Colin", "Colin Glass & Surface Cleaner Spray", "500ml", "Bottle", 88, 115, 104, 62, 12, "Streak-free shine glass & mirror spray"),
            new("Household Cleaning", "Colin", "Colin Glass Cleaner Refill", "1L", "Bottle", 142, 185, 165, 40, 8, "Value refill bottle for glass surfaces"),
            new("Household Cleaning", "Dettol", "Dettol Disinfectant Multi-Use Liquid", "1L", "Bottle", 275, 365, 325, 36, 8, "Home & laundry antiseptic disinfectant"),
            new("Household Cleaning", "Good Knight", "Good Knight Gold Flash Refill Twin", "2x45ml", "Multipack", 128, 165, 149, 8, 10, "Mosquito repellent liquid vaporizer twin pack"),

            // 10. Spices & Masala (20)
            new("Spices & Masala", "MDH", "MDH Deggi Mirch Powder", "100g", "Box", 76, 98, 89, 72, 15, "Mild spicy vibrant red chilli blend 100g"),
            new("Spices & Masala", "MDH", "MDH Garam Masala", "100g", "Box", 78, 99, 92, 68, 15, "Aromatic whole-spice traditional garam masala"),
            new("Spices & Masala", "MDH", "MDH Kitchen King Masala", "100g", "Box", 72, 92, 85, 74, 15, "All-purpose North Indian curry masala"),
            new("Spices & Masala", "MDH", "MDH Chana Masala", "100g", "Box", 68, 88, 80, 62, 12, "Tangy spiced chole & chana masala blend"),
            new("Spices & Masala", "MDH", "MDH Chunky Chat Masala", "100g", "Box", 66, 85, 78, 60, 12, "Zesty black salt & dry mango chaat spice"),
            new("Spices & Masala", "Everest", "Everest Kashmiri Lal Chilli Powder", "100g", "Box", 82, 105, 95, 65, 15, "Rich red colour mild Kashmiri chilli powder"),
            new("Spices & Masala", "Everest", "Everest Turmeric (Haldi) Powder", "200g", "Box", 58, 76, 68, 78, 15, "High-curcumin pure golden turmeric powder"),
            new("Spices & Masala", "Everest", "Everest Coriander (Dhaniya) Powder", "200g", "Box", 54, 70, 64, 70, 15, "Freshly ground aromatic coriander powder"),
            new("Spices & Masala", "Everest", "Everest Pav Bhaji Masala", "100g", "Box", 70, 90, 82, 58, 12, "Authentic Mumbai street-style pav bhaji blend"),
            new("Spices & Masala", "Everest", "Everest Shahi Biryani Masala", "50g", "Box", 64, 82, 75, 52, 10, "Saffron-note royal biryani spice mix"),
            new("Spices & Masala", "Everest", "Everest Sambhar Masala", "100g", "Box", 68, 88, 79, 55, 12, "Traditional South Indian sambhar spice blend"),
            new("Spices & Masala", "Catch", "Catch Black Pepper (Kali Mirch) Sprinkler", "50g", "Bottle", 88, 115, 104, 48, 10, "Tabletop Tellicherry black pepper sprinkler"),
            new("Spices & Masala", "Catch", "Catch Jeera (Cumin) Powder", "100g", "Box", 78, 99, 90, 56, 12, "Roasted aromatic ground cumin powder"),
            new("Spices & Masala", "Catch", "Catch Hing (Asafoetida)", "50g", "Bottle", 112, 145, 132, 42, 10, "Strong pure compounded asafoetida"),
            new("Spices & Masala", "Catch", "Catch Kasuri Methi", "50g", "Box", 42, 55, 49, 64, 12, "Sun-dried fragrant fenugreek leaves"),
            new("Spices & Masala", "Tata Sampann", "Tata Sampann Turmeric Powder", "200g", "Pack", 64, 84, 76, 62, 12, "Salem turmeric with natural essential oils"),
            new("Spices & Masala", "Tata Sampann", "Tata Sampann Chilli Powder", "200g", "Pack", 88, 115, 104, 58, 12, "Guntur & Byadagi blend red chilli powder"),
            new("Spices & Masala", "Tata Sampann", "Tata Sampann Garam Masala", "100g", "Pack", 84, 110, 98, 54, 10, "Chef Ranveer Brar crafted garam masala"),
            new("Spices & Masala", "Tata Sampann", "Tata Sampann Whole Cumin (Jeera)", "200g", "Pack", 148, 190, 172, 44, 10, "100% pure Unjha whole cumin seeds"),
            new("Spices & Masala", "Badshah", "Badshah Rajwadi Garam Masala", "100g", "Box", 76, 98, 88, 8, 10, "Rich royal aromatic spice blend 100g")
        };
    }
}
