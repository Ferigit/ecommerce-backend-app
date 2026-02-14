import bcrypt from 'bcrypt';

const run = async () => {
  const password = 'NewAdmin123!'; // <- put your NEW admin password here
  const hash = await bcrypt.hash(password, 12);
  console.log('Plain password:', password);
  console.log('Hash to use in database:', hash);
};

run();