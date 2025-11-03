// ゲーム設定
const config = {
    type: Phaser.AUTO,
    width: 800,
    height: 600,
    parent: 'game-container',
    backgroundColor: '#000',
    physics: {
        default: 'arcade',
        arcade: {
            gravity: { y: 0 },
            debug: false
        }
    },
    scene: {
        preload: preload,
        create: create,
        update: update
    }
};

const game = new Phaser.Game(config);

// ゲーム変数
let player;
let cursors;
let dots;
let walls;
let score = 0;
let scoreText;
let gameOverText;
let winText;
let totalDots = 0;
let dotsCollected = 0;

// レベルマップ (1=壁, 0=通路, 2=ドット)
const level = [
    [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
    [1, 2, 2, 2, 2, 2, 2, 1, 1, 2, 2, 2, 2, 2, 2, 1],
    [1, 2, 1, 1, 2, 1, 2, 2, 2, 2, 1, 2, 1, 1, 2, 1],
    [1, 2, 1, 2, 2, 2, 2, 1, 1, 2, 2, 2, 2, 1, 2, 1],
    [1, 2, 2, 2, 1, 2, 2, 2, 2, 2, 2, 1, 2, 2, 2, 1],
    [1, 2, 1, 2, 2, 2, 1, 1, 1, 1, 2, 2, 2, 1, 2, 1],
    [1, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 1],
    [1, 1, 2, 1, 1, 2, 1, 0, 0, 1, 2, 1, 1, 2, 1, 1],
    [1, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 1],
    [1, 2, 1, 2, 2, 2, 1, 1, 1, 1, 2, 2, 2, 1, 2, 1],
    [1, 2, 2, 2, 1, 2, 2, 2, 2, 2, 2, 1, 2, 2, 2, 1],
    [1, 2, 1, 1, 2, 2, 2, 1, 1, 2, 2, 2, 1, 1, 2, 1],
    [1, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 1],
    [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1]
];

const TILE_SIZE = 40;

function preload() {
    // グラフィックスは動的に生成
}

function create() {
    // 壁グループの作成
    walls = this.physics.add.staticGroup();

    // ドットグループの作成
    dots = this.physics.add.group();

    // レベルの構築
    for (let y = 0; y < level.length; y++) {
        for (let x = 0; x < level[y].length; x++) {
            const posX = x * TILE_SIZE + TILE_SIZE / 2;
            const posY = y * TILE_SIZE + TILE_SIZE / 2;

            if (level[y][x] === 1) {
                // 壁の作成
                const wall = this.add.rectangle(posX, posY, TILE_SIZE, TILE_SIZE, 0x0000ff);
                this.physics.add.existing(wall, true);
                walls.add(wall);
            } else if (level[y][x] === 2) {
                // ドットの作成
                const dot = this.add.circle(posX, posY, 4, 0xffff00);
                this.physics.add.existing(dot);
                dot.body.setCircle(4);
                dot.body.setAllowGravity(false);
                dots.add(dot);
                totalDots++;
            }
        }
    }

    // プレイヤーの作成
    player = this.add.circle(TILE_SIZE * 1.5, TILE_SIZE * 1.5, 15, 0xff0000);
    this.physics.add.existing(player);
    player.body.setCollideWorldBounds(true);
    player.body.setCircle(15);
    player.speed = 200;

    // 衝突設定
    this.physics.add.collider(player, walls);
    this.physics.add.overlap(player, dots, collectDot, null, this);

    // キーボード入力
    cursors = this.input.keyboard.createCursorKeys();

    // スコアテキスト
    scoreText = this.add.text(16, 16, 'スコア: 0', {
        fontSize: '24px',
        fill: '#fff'
    });

    // ゲームオーバーテキスト（非表示）
    gameOverText = this.add.text(400, 300, 'ゲームオーバー', {
        fontSize: '48px',
        fill: '#ff0000'
    });
    gameOverText.setOrigin(0.5);
    gameOverText.setVisible(false);

    // 勝利テキスト（非表示）
    winText = this.add.text(400, 300, 'クリア！\nおめでとう！', {
        fontSize: '48px',
        fill: '#00ff00',
        align: 'center'
    });
    winText.setOrigin(0.5);
    winText.setVisible(false);
}

function update() {
    // ゲームオーバー時は操作無効
    if (gameOverText.visible || winText.visible) {
        player.body.setVelocity(0, 0);
        return;
    }

    // プレイヤーの移動
    player.body.setVelocity(0, 0);

    if (cursors.left.isDown) {
        player.body.setVelocityX(-player.speed);
    } else if (cursors.right.isDown) {
        player.body.setVelocityX(player.speed);
    }

    if (cursors.up.isDown) {
        player.body.setVelocityY(-player.speed);
    } else if (cursors.down.isDown) {
        player.body.setVelocityY(player.speed);
    }

    // 対角移動の速度調整
    if ((cursors.left.isDown || cursors.right.isDown) &&
        (cursors.up.isDown || cursors.down.isDown)) {
        player.body.velocity.normalize().scale(player.speed);
    }
}

function collectDot(player, dot) {
    dot.destroy();
    score += 10;
    dotsCollected++;
    scoreText.setText('スコア: ' + score);

    // 全ドット収集でクリア
    if (dotsCollected >= totalDots) {
        winText.setVisible(true);
    }
}
