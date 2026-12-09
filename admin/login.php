<?php require __DIR__.'/../config/bootstrap.php';
if (!empty($_SESSION['admin_id'])) { header('Location: index.php'); exit; }
$error='';
if ($_SERVER['REQUEST_METHOD']==='POST') {
 csrf_check(); $q=$pdo->prepare("SELECT id,password_hash FROM admins WHERE username=? LIMIT 1"); $q->execute([trim($_POST['username']??'')]); $a=$q->fetch();
 if ($a && password_verify($_POST['password']??'', $a['password_hash'])) { session_regenerate_id(true); $_SESSION['admin_id']=$a['id']; header('Location: index.php'); exit; }
 $error='Invalid username or password.';
}
?><!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="../assets/style.css"><title>Admin login</title></head><body class="login"><form class="card loginbox" method="post"><h1>Admin sign in</h1><?php if($error):?><p class="error"><?=e($error)?></p><?php endif;?><input name="username" required placeholder="Username"><input type="password" name="password" required placeholder="Password"><input type="hidden" name="csrf" value="<?=e(csrf_token())?>"><button>Sign in</button></form></body></html>
