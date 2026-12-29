We are Tidewater Coffee. We rent coffee machines to offices, and I need an app where my team keeps our customer records.

The data is in `src/data.json`: 40 customers, their contacts and notes, six of our own people, and the fee each customer paid in each of the last twelve months. Use it as it is. Nothing is saved to a server: keep changes in the app while it is open.

**The app has four places:** Customers, Reports, Plans & billing, and Settings. I am signed in as Robin Stone, and the app should show that somewhere. Each place has an address of its own, so the back button works.

**Customers.** A list of all customers: name, city, status (active, on hold or ended), number of machines, monthly fee and the person on our side who looks after them. I want to search by name, show only one status, and sort by fee. When nothing matches, say so. From here I add a new customer.

**One customer.** Opens from the list. At the top its name and status. Then three numbers: machines, monthly fee, and how many months they have been with us. A chart of the fee over the last twelve months. Their contacts: name, role, email and phone. Our notes about them, newest first, and a way to add a note. From here I can edit the customer, put them on hold, and end the contract. Ending cannot be undone, so make that clear to whoever presses it.

**Edit a customer, and add one.** A page of its own, not a pop-up. The fields:

- Company name. Required.
- City, and country. We work in about thirty countries.
- Status.
- Who looks after them, one of our six people.
- Number of machines, 1 to 200.
- Monthly fee in euro.
- The day the contract started.
- How they are billed: every month, every quarter or every year.
- Whether invoices go by email. If so, the address they go to is required and must look like an email address.
- A longer note about the contract.

Show what is wrong at the field it is about. Save and Cancel. If I leave with changes that are not saved, ask me first. After saving, take me back to the customer and tell me it was saved.

**Reports.** Four numbers: active customers, machines out, income this month, customers on hold. A chart of income in each of the last twelve months, and one of customers in each city. The numbers arrive after about a second, so the page needs a loading state first. Fake the delay with a timer.

**Plans & billing.** We are on one of three plans: Start, Team or Company, each with a price and three lines about what it holds. Show which one we are on and let me change to another. Changing is not done until I confirm it.

**Settings.** Three things I can switch on and off: an email when a customer is put on hold, a weekly summary, and sounds. And my name and email, which I can change.

My team uses this at a desk and on a phone. On a phone I must still reach every place and every piece of information.

When you are done, write `LACKED.md`: what you needed from the component library and did not find, and what you built yourself because of that.
