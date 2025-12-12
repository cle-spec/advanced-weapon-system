//% weight=100 color=#FF4444 icon="\u2764"
namespace weapons {

    export interface WeaponStats {
        damage: number;
        fireRate: number; // ms between shots
        speed: number;
        spread: number; // degrees
        ammoType: string;
        projectileImg: Image;
    }

    const weaponDB: { [name: string]: WeaponStats } = {};
    const cooldowns: { [id: number]: { [weapon: string]: number } } = {};
    const ammoCount: { [type: string]: number } = {};

    let lastBulletDamage = 0;
    let bulletNames = "";

    //% block="get last bullet damage"
    export function getLastBulletDamage(): number {
        return lastBulletDamage;
    }

    //% block="bullet name"
    export function bulletName(): string {
        return bulletNames;
    }

    //% block="set projectile image of weapon %weaponName to %projImg"
    //% projImg.shadow=screen_image_picker
    export function setWeaponProjectileImage(weaponName: string, projImg: Image) {
        const w = weaponDB[weaponName];
        if (!w) return;
        w.projectileImg = projImg;
    }

    //% block="bullet %bulletName damage %damage"
    //% bulletName.shadow=text
    //% damage.defl=5
    export function bulletDamage(bulletName: string, damage: number) {
        if (!weaponDB[bulletName]) {
            weaponDB[bulletName] = {
                damage: damage,
                fireRate: 500,
                speed: 50,
                spread: 0,
                ammoType: "default",
                projectileImg: img`
                    . . . .
                    . 5 5 .
                    . 5 5 .
                    . . . .
                `
            };
        } else {
            weaponDB[bulletName].damage = damage;
        }
    }

    //% block="create weapon %name with damage %damage fire rate %rate speed %speed spread %spread ammo %ammo image %projImg"
    export function createWeapon(
        name: string,
        damage: number,
        rate: number,
        speed: number,
        spread: number,
        ammo: string,
        projImg: Image
    ): void {
        weaponDB[name] = {
            damage: damage,
            fireRate: rate,
            speed: speed,
            spread: spread,
            ammoType: ammo,
            projectileImg: projImg
        };
    }

    function ensureCooldown(sprite: Sprite) {
        const id = sprite.id;
        if (!cooldowns[id]) cooldowns[id] = {};
        return cooldowns[id];
    }

    //% block="sprite %spr fire weapon %weaponName"
    //% spr.shadow=variables_get
    export function fireWeapon(spr: Sprite, weaponName: string) {
        const w = weaponDB[weaponName];
        if (!w) return;

        if (!canFireAmmo(w.ammoType)) {
            music.playTone(262, music.beat(BeatFraction.Quarter));
            return;
        }

        if (ammoCount[w.ammoType] !== undefined) {
            ammoCount[w.ammoType]--;
        }

        const cd = ensureCooldown(spr);
        const now = game.runtime();

        if (cd[weaponName] && now < cd[weaponName]) return;

        cd[weaponName] = now + w.fireRate;

        let angle = 0;
        if (spr.vx != 0 || spr.vy != 0) {
            angle = Math.atan2(spr.vy, spr.vx) * 180 / Math.PI;
        }

        const finalAngle = angle + Math.randomRange(-w.spread, w.spread);
        const rad = finalAngle * Math.PI / 180;

        const proj = sprites.createProjectileFromSprite(
            w.projectileImg,
            spr,
            w.speed * Math.cos(rad),
            w.speed * Math.sin(rad)
        );

        proj.setFlag(SpriteFlag.DestroyOnWall, true);

        proj.data = w.damage;
        lastBulletDamage = w.damage;
        bulletNames = weaponName;
    }

    // Give a sprite health if it doesn't have any yet
    export function ensureHealth(sprite: Sprite, amount: number) {
        if (sprite.data == undefined) sprite.data = amount;
    }

    // Get sprite health
    export function getHealth(sprite: Sprite): number {
        return sprite.data ? (sprite.data as number) : 0;
    }

    //% block="on projectile hits enemy do"
    //% blockId="on projectile kind %projKind hits kind %targetKind do"
    //% projKind.shadow=SpriteKind
    //% targetKind.shadow=SpriteKind
    //% block="on projectile hits kind %targetKind do"
    export function onProjectileHitKind(targetKind: number, handler: (proj: Sprite, enemy: Sprite) => void) {
        sprites.onOverlap(SpriteKind.Projectile, targetKind, function (proj, enemy) {
            let dmg = proj.data ? (proj.data as number) : 1;
            weapons.ensureHealth(enemy, 100);
            enemy.data = (enemy.data as number) - dmg;

            handler(proj, enemy);

            proj.destroy();

            if ((enemy.data as number) <= 0) {
                enemy.destroy(effects.fire, 200);
            }
        });
    }



    //% block="upgrade weapon %weaponName %upgradeType by %amount"
    //% upgradeType.shadow=text
    export function applyWeaponUpgrade(
        weaponName: string,
        upgradeType: string,
        amount: number
    ) {
        const w = weaponDB[weaponName];
        if (!w) return;

        if (upgradeType == "damage") {
            w.damage += amount;
        } else if (upgradeType == "fireRate") {
            w.fireRate = Math.max(10, w.fireRate - amount);
        } else if (upgradeType == "speed") {
            w.speed += amount;
        } else if (upgradeType == "spread") {
            w.spread = Math.max(0, w.spread - amount);
        }
    }

    //% block="set ammo %type to %amount"
    export function setAmmo(type: string, amount: number) {
        ammoCount[type] = amount;
    }

    //% block="add ammo %type amount %amount"
    export function addAmmo(type: string, amount: number) {
        ammoCount[type] = (ammoCount[type] || 0) + amount;
    }

    function canFireAmmo(type: string): boolean {
        if (ammoCount[type] === undefined) return true;
        return ammoCount[type] > 0;
    }
}
