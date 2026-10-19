// Bangladesh Administrative Divisions & Districts
export const BD_DIVISIONS: Record<string, string[]> = {
  Dhaka: [
    'Dhaka', 'Gazipur', 'Narayanganj', 'Narsingdi', 'Manikganj',
    'Munshiganj', 'Tangail', 'Kishoreganj', 'Faridpur', 'Madaripur',
    'Shariatpur', 'Rajbari', 'Gopalganj',
  ],
  Chattogram: [
    'Chattogram', "Cox's Bazar", 'Comilla', 'Noakhali', 'Feni',
    'Lakshmipur', 'Chandpur', 'Brahmanbaria', 'Rangamati', 'Khagrachhari', 'Bandarban',
  ],
  Rajshahi: [
    'Rajshahi', 'Bogura', 'Chapai Nawabganj', 'Naogaon', 'Natore',
    'Sirajganj', 'Pabna', 'Joypurhat',
  ],
  Khulna: [
    'Khulna', 'Bagerhat', 'Satkhira', 'Jashore', 'Narail',
    'Magura', 'Jhenaidah', 'Kushtia', 'Chuadanga', 'Meherpur',
  ],
  Sylhet: ['Sylhet', 'Moulvibazar', 'Habiganj', 'Sunamganj'],
  Barishal: [
    'Barishal', 'Bhola', 'Patuakhali', 'Barguna', 'Pirojpur', 'Jhalokati',
  ],
  Rangpur: [
    'Rangpur', 'Gaibandha', 'Nilphamari', 'Kurigram', 'Lalmonirhat',
    'Dinajpur', 'Thakurgaon', 'Panchagarh',
  ],
  Mymensingh: ['Mymensingh', 'Netrokona', 'Sherpur', 'Jamalpur'],
};

export const BD_DIVISIONS_LIST = Object.keys(BD_DIVISIONS);
